import "server-only";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { renderAsync } from "@resvg/resvg-js";
import sharp from "sharp";
import type { PosterSize } from "@/data/sizes";
import { kit } from "@/lib/kit";
import type { Placed } from "@/lib/overlap";
import { cutMark, photoMark } from "@/lib/prompt";
import { runInSandbox } from "@/lib/sandbox";
import { checkWeight } from "@/lib/weight";

/** A text that the kit placed, to check if it can be read. */
type PlacedText = {
  value: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  size: number;
};

/** In milliseconds. After this, the visitor gets an answer. */
const maxRenderTime = 45_000;
/** Enough to find the color behind a text. */
const maxPixels = 50_000;

/**
 * Runs the drawing program that Claude wrote, after our kit of drawing tools,
 * and returns its SVG and what the kit placed. The messages of the errors go back to Claude.
 */
export async function runDrawing(
  code: string,
  photoCount: number,
  size: PosterSize,
  /** Better text colors, from findBetterColors. */
  colors: Record<number, string> = {},
) {
  const answer = await runInSandbox(`(function () {
const colors = ${JSON.stringify(colors)}, W = ${size.width}, H = ${size.height};
${kit}
const result = (function () {
${code}
})();
const drawn = Array.isArray(result) ? poster(result) : result;
if (typeof drawn !== "string") throw new Error("The program has to return the SVG as a string.");
return JSON.stringify({
  svg: drawn.trim().replace(/^<svg\\b[^>]*>/, (root) => root + "<defs>" + defs.join("") + "</defs>"),
  texts: written,
  placed,
});
})()`);
  if (answer.length > 10_000_000) throw new Error("The drawing is too large. Use fewer shapes.");
  const { svg, texts, placed } = JSON.parse(answer) as {
    svg: string;
    texts: PlacedText[];
    placed: Placed[];
  };
  return { svg: checkSvg(tidySvg(svg), photoCount, size), texts, placed };
}

function withoutComments(svg: string) {
  let kept = "";
  let at = 0;
  for (;;) {
    const start = svg.indexOf("<!--", at);
    if (start < 0) return kept + svg.slice(at);
    const end = svg.indexOf("-->", start + 4);
    if (end < 0) throw new Error("A comment has no end.");
    kept += svg.slice(at, start);
    at = end + 3;
  }
}

/** Repairs what would make the whole SVG unreadable. */
function tidySvg(svg: string) {
  return withoutComments(svg)
    // More makes no difference to see, but takes forever.
    .replace(/\bnumOctaves\s*=\s*(["'])(?!\s*[1-6]\s*\1)[^"']*\1/g, 'numOctaves="4"')
    .replace(/\bxlink:href\b/g, "href")
    .replace(/&nbsp;/g, " ")
    .replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/gi, "&amp;");
}

/** The renderer can open files on the server, so only our own links may stay. */
function checkSvg(svg: string, photoCount: number, size: PosterSize) {
  if (svg.length > 3_000_000) {
    throw new Error("The SVG is larger than 3 MB. Use fewer shapes.");
  }
  const root = svg.match(/^<svg\b[^>]*>/)?.[0];
  if (!root || !svg.endsWith("</svg>")) {
    throw new Error("Return one complete <svg> element.");
  }
  const box = `0 0 ${size.width} ${size.height}`;
  if (root.match(/viewBox\s*=\s*["']([^"']*)["']/)?.[1] !== box) {
    throw new Error(`The root needs viewBox="${box}".`);
  }
  if (/<!|<\?/.test(svg)) {
    throw new Error("Don't use DOCTYPE, CDATA or processing instructions.");
  }
  // Every "href" has to be a complete, plain attribute that we can check.
  const links = [...svg.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/g)].map((m) => m[2]);
  const mentions = svg.match(/\bhref\b/gi)?.length ?? 0;
  const marks = Array.from({ length: photoCount }, (_, i) => photoMark(i));
  const cuts = marks.map((_, i) => cutMark(i));
  // A photo that is cut out counts as that photo.
  const photoOf = (link: string) => marks[cuts.indexOf(link)] ?? link;
  if (
    links.length !== mentions ||
    links.some((link) => !marks.includes(photoOf(link)) && !/^#[\w-]+$/.test(link))
  ) {
    throw new Error(`Only links to "#id" and "${marks.join('", "')}" are allowed.`);
  }
  for (const mark of marks) {
    const times = links.filter((link) => photoOf(link) === mark).length;
    if (times !== 1) {
      throw new Error(`Place ${mark} exactly once. It is there ${times} times.`);
    }
  }
  checkWeight(svg);
  return svg;
}

const fontFolder = join(process.cwd(), "node_modules/@expo-google-fonts");
/** Only the weights that the prompt promises. */
const fontStyles = {
  "playfair-display": /^(400Regular|700Bold)(_Italic)?$|^900Black$/,
  roboto: /^(400Regular|500Medium|700Bold|900Black)$/,
};
let fontFiles: string[] | null = null;

function getFonts() {
  fontFiles ??= Object.entries(fontStyles).flatMap(([font, wanted]) =>
    readdirSync(join(fontFolder, font))
      .filter((style) => wanted.test(style))
      .flatMap((style) =>
        readdirSync(join(fontFolder, font, style))
          .filter((file) => file.endsWith(".ttf"))
          .map((file) => join(fontFolder, font, style, file)),
      ),
  );
  return fontFiles;
}

/** Turns the SVG into a PNG. "logo" is SVG code that goes on top. */
export async function renderPoster(
  svg: string,
  {
    photos,
    cuts = [],
    logo,
    size,
  }: {
    photos: string[];
    /** The same photos without their background. Empty when it isn't plain. */
    cuts?: string[];
    logo: string;
    size: PosterSize;
  },
  width: number = size.width,
) {
  const end = svg.lastIndexOf("</svg>");
  const complete = (svg.slice(0, end) + logo + "</svg>").replace(
    /\bhref\s*=\s*(["'])PRODUCT_PHOTO_(\d)(_CUT)?\1/g,
    (_, _quote, number, cut) => {
      const link = (cut ? cuts : photos)[number - 1];
      if (!link) {
        throw new Error(`Photo ${number} can't be cut out: its background isn't plain. Use it without cut.`);
      }
      return `href="${link}"`;
    },
  );
  const rendering = renderAsync(complete, {
    fitTo: { mode: "width", value: width },
    font: {
      loadSystemFonts: false,
      fontFiles: getFonts(),
      defaultFontFamily: "Roboto",
    },
  });
  let timer: NodeJS.Timeout | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Drawing takes too long. Use fewer shapes and filters.")),
      maxRenderTime,
    );
  });
  try {
    return (await Promise.race([rendering, tooLong])).asPng();
  } finally {
    clearTimeout(timer);
  }
}

/** How light a color looks, from 0 to 1. */
function lightness([r, g, b]: number[]) {
  const [x, y, z] = [r, g, b].map((v) =>
    v <= 10 ? v / 3295 : ((v / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

/**
 * Finds texts that are hard to read and gives them white or near-black.
 * The keys are the places in "texts".
 */
export async function findBetterColors(poster: Buffer, texts: PlacedText[]) {
  const { data, info } = await sharp(poster)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const colors: Record<number, string> = {};

  texts.slice(0, 40).forEach((text, i) => {
    const fill = /^#[0-9a-f]{6}$/i.test(text.fill)
      ? [1, 3, 5].map((n) => parseInt(text.fill.slice(n, n + 2), 16))
      : null;
    if (fill) {
      // The background is every pixel that doesn't have the color of the text.
      const behind: number[] = [];
      let pixels = 0;
      const [left, top, right, bottom] = [
        Math.max(0, text.x),
        Math.max(0, text.y),
        Math.min(info.width - 1, text.x + text.w),
        Math.min(info.height - 1, text.y + text.h),
      ].map((v) => Math.floor(v));
      const area = Math.max(0, right - left) * Math.max(0, bottom - top);
      const step = Math.max(2, Math.ceil(Math.sqrt(area / maxPixels)));
      for (let y = top; y < bottom; y += step) {
        for (let x = left; x < right; x += step) {
          pixels++;
          const at = (y * info.width + x) * 3;
          const pixel = [data[at], data[at + 1], data[at + 2]];
          const distance = Math.hypot(...pixel.map((v, n) => v - fill[n]));
          if (distance > 40) behind.push(lightness(pixel));
        }
      }
      behind.sort((a, b) => a - b);
      // With hardly any other pixels, the background has the same color.
      const back =
        behind.length > pixels / 10
          ? behind[behind.length >> 1]
          : lightness(fill);
      const front = lightness(fill);
      const contrast =
        (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
      if (contrast < (text.size < 60 ? 4 : 3)) {
        colors[i] = back > 0.18 ? "#1a1410" : "#ffffff";
      }
    }
  });
  return colors;
}

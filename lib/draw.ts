import "server-only";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { renderAsync } from "@resvg/resvg-js";
import {
  newQuickJSWASMModule,
  shouldInterruptAfterDeadline,
} from "quickjs-emscripten";
import { photoMark } from "@/lib/prompt";

/**
 * Runs the drawing program that Claude wrote and returns its SVG. It runs in a
 * sandbox (QuickJS): no files, no network, no keys, and it is stopped when it
 * takes too long. The messages of the errors go back to Claude.
 */
export async function runDrawing(code: string, photoCount: number) {
  // A new sandbox each time, so a crash can't reach another drawing.
  const runtime = (await newQuickJSWASMModule()).newRuntime();
  runtime.setMemoryLimit(64 * 1024 * 1024);
  runtime.setMaxStackSize(512 * 1024);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + 3000));
  const context = runtime.newContext();
  try {
    const result = context.evalCode(`(function () {\n${code}\n})()`);
    if (result.error) {
      const error = context.dump(result.error);
      result.error.dispose();
      throw new Error(`The program failed: ${error?.message ?? error}`);
    }
    const svg: unknown = context.dump(result.value);
    result.value.dispose();
    if (typeof svg !== "string") {
      throw new Error("The program has to return the SVG as a string.");
    }
    return checkSvg(svg.trim(), photoCount);
  } finally {
    try {
      context.dispose();
      runtime.dispose();
    } catch {
      // Out of memory breaks the cleaning up too. The sandbox is dropped anyway.
    }
  }
}

/** The renderer can open files on the server, so only our own links may stay. */
function checkSvg(svg: string, photoCount: number) {
  if (svg.length > 3_000_000) {
    throw new Error("The SVG is larger than 3 MB. Use fewer shapes.");
  }
  const root = svg.match(/^<svg\b[^>]*>/)?.[0];
  if (!root || !svg.endsWith("</svg>")) {
    throw new Error("Return one complete <svg> element.");
  }
  if (!/viewBox\s*=\s*["']0 0 1080 1920["']/.test(root)) {
    throw new Error('The root needs viewBox="0 0 1080 1920".');
  }
  if (/<!(?!--)|<\?/.test(svg)) {
    throw new Error("Don't use DOCTYPE, CDATA or processing instructions.");
  }
  // Every "href" has to be a complete, plain attribute that we can check.
  const links = [...svg.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/g)].map((m) => m[2]);
  const mentions = svg.match(/\bhref\b/gi)?.length ?? 0;
  const marks = Array.from({ length: photoCount }, (_, i) => photoMark(i));
  if (
    links.length !== mentions ||
    links.some((link) => !marks.includes(link) && !/^#[\w-]+$/.test(link))
  ) {
    throw new Error(`Only links to "#id" and "${marks.join('", "')}" are allowed.`);
  }
  for (const mark of marks) {
    const times = links.filter((link) => link === mark).length;
    if (times !== 1) {
      throw new Error(`Place ${mark} exactly once. It is there ${times} times.`);
    }
  }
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
  { photos, logo, width }: { photos: string[]; logo: string; width: number },
) {
  const end = svg.lastIndexOf("</svg>");
  const complete = (svg.slice(0, end) + logo + "</svg>").replace(
    /\bhref\s*=\s*(["'])PRODUCT_PHOTO_(\d)\1/g,
    (_, _quote, number) => `href="${photos[number - 1]}"`,
  );
  const picture = await renderAsync(complete, {
    fitTo: { mode: "width", value: width },
    font: {
      loadSystemFonts: false,
      fontFiles: getFonts(),
      defaultFontFamily: "Roboto",
    },
  });
  return picture.asPng();
}

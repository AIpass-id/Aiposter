import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type {
  BetaContentBlockParam,
  BetaToolResultContentBlockParam,
} from "@anthropic-ai/sdk/resources/beta/messages";
import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import sharp from "sharp";
import { cutOut } from "@/lib/cutout";
import { findBetterColors, renderPoster, runDrawing } from "@/lib/draw";
import { findSize, type PosterSize } from "@/data/sizes";
import { findEmpty, findOverlaps } from "@/lib/overlap";
import type { Edit } from "@/lib/edit";
import {
  buildEditPrompt,
  buildPolishPrompt,
  buildPrompt,
  logoSize,
  logoSpot,
  photoMark,
  systemPrompt,
} from "@/lib/prompt";
import type { Progress } from "@/lib/progress";
import type { SavedChoices } from "@/types";

const model = "claude-opus-5-6";
/** After its first drawing, Claude sees the poster and can fix it this often. */
const maxFixes = 5;
/** Then come these, only for the lettering and the space. */
const polishFixes = 2;
/** Claude stops here, so there is time left to finish (see maxDuration). */
const maxTime = 245_000;
/** No new fix after this, and none that takes longer than that: the last two need time too. */
const lastFix = 110_000;
const maxFixing = 140_000;
/** Later than this, there is no time for the last two. */
const lastPolish = 195_000;
/** Still thinking by then, without a line of a drawing? Then it gets one shorter try. */
const maxFirst = 60_000;
/** That try only starts before this, or it can't finish either. */
const maxWait = 170_000;
/** Vercel limits an answer to 4.5 MB: this leaves room for four posters. */
const maxPosterSize = 750_000;

/** Our pages send small JPG and PNG files. Anything else isn't opened. */
export async function isPicture(file: File) {
  const info = await sharp(await file.arrayBuffer())
    .metadata()
    .catch(() => null);
  return (
    info !== null &&
    ["jpeg", "png"].includes(info.format) &&
    info.width * info.height <= 25_000_000
  );
}

/** Asks Claude something free, to see if the key works and has credit. */
export async function isClaudeReady() {
  try {
    await new Anthropic().messages.countTokens(
      { model, messages: [{ role: "user", content: "Hi" }] },
      { timeout: 10_000, maxRetries: 1 },
    );
    return true;
  } catch (error) {
    console.error(
      "Claude can't be used:",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}

const toDataUrl = (picture: Buffer, type: string) =>
  `data:image/${type};base64,${picture.toString("base64")}`;

type Pictures = {
  choices: SavedChoices;
  /** In the same order as choices.products. */
  photos: File[];
  logo: File | null;
};

/** What a program needs to become a poster. */
type Art = {
  photos: string[];
  /** Without their background, or "". */
  cuts: string[];
  logo: string;
  logoPosition: SavedChoices["logoPosition"];
  size: PosterSize;
  /** Claude made the layout now, so it may be told to use the empty parts. */
  isNew: boolean;
};
/** "problems" are the mistakes that lib/overlap.ts measured. */
type Picture = { poster: Buffer; svg: string; problems: string[] };
type Drawing = Picture & { code: string };
/** The poster as a data URL, and the program that drew it. */
type Made = { image: string; code: string };

async function finish(drawing: Drawing, art: Art): Promise<Made> {
  let { poster } = drawing;
  const { output } = art.size;
  if (output && output.width !== art.size.width) {
    // Drawn again instead of stretched, so large sizes stay sharp.
    const exact = await renderPoster(drawing.svg, art, output.width);
    poster = await sharp(exact)
      .resize(output.width, output.height, { fit: "fill" })
      .png()
      .toBuffer();
  }
  return { image: toDataUrl(await toJpeg(poster), "jpeg"), code: drawing.code };
}

/** What Claude looks at: large enough to read, and cheaper. */
const smallCopy = (poster: Buffer) =>
  sharp(poster)
    .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();

const pictureBlock = (picture: Buffer) => ({
  type: "image" as const,
  source: {
    type: "base64" as const,
    media_type: "image/jpeg" as const,
    data: picture.toString("base64"),
  },
});

/** For the waiting page. Small, because there are many of them. */
const previewOf = async (poster: Buffer) =>
  toDataUrl(
    await sharp(poster)
      .resize(640, 640, { fit: "inside" })
      .jpeg({ quality: 72 })
      .toBuffer(),
    "jpeg",
  );

type Report = (progress: Progress) => void;
/** A step without the number of the poster. */
type Step = Progress extends infer P ? (P extends Progress ? Omit<P, "poster"> : never) : never;

async function readPictures({ choices, photos, logo }: Pictures) {
  const size = photos.length > 1 ? 1200 : 1600;
  return {
    photos: await Promise.all(
      photos.map(async (photo) => {
        const { data, info } = await sharp(await photo.arrayBuffer())
          .rotate()
          .resize(size, size, { fit: "inside", withoutEnlargement: true })
          .flatten({ background: "#fff" })
          .jpeg({ quality: 90 })
          .toBuffer({ resolveWithObject: true });
        // Only an extra: without it, the photo keeps its background.
        const cut = await cutOut(data).catch(() => null);
        return { data, info, cut };
      }),
    ),
    logo: logo ? await logoCode(logo, choices) : "",
  };
}

/**
 * Makes the posters as data URLs. For each poster one Claude writes a program
 * that draws it, looks at the result and fixes it. When some posters fail, the
 * others are still returned.
 */
export async function makePosters(input: Pictures, report: Report) {
  const { choices } = input;
  const { photos, logo } = await readPictures(input);
  // Claude looks at small copies: they cost fewer tokens. The poster gets the real ones.
  const small = await Promise.all(
    photos.map((photo) =>
      sharp(photo.data)
        .resize(900, 900, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer(),
    ),
  );

  const signal = AbortSignal.timeout(maxTime);
  const art: Art = {
    photos: photos.map((photo) => toDataUrl(photo.data, "jpeg")),
    cuts: photos.map(({ cut }) => (cut ? toDataUrl(cut.data, "png") : "")),
    logo,
    logoPosition: choices.logoPosition,
    size: findSize(choices),
    isNew: true,
  };
  const results = await Promise.allSettled(
    Array.from({ length: choices.count }, async (_, variation) => {
      const tell = (step: Step) => report({ poster: variation, ...step } as Progress);
      try {
        const brief = buildPrompt(
          { ...choices, showLogo: logo !== "" },
          photos.map(({ info, cut }) => ({
            width: info.width,
            height: info.height,
            cut: cut?.info,
          })),
          variation,
        );
        const startedAt = Date.now();
        const first = await askClaude({
          content: [
            ...small.flatMap((photo, i) => [
              { type: "text" as const, text: `${photoMark(i)}:` },
              pictureBlock(photo),
            ]),
            { type: "text", text: brief },
          ],
          art,
          signal,
          tell,
        });
        const drawing =
          Date.now() - startedAt < lastPolish
            ? await polish(first, brief, { art, signal, tell })
            : first;
        const made = await finish(drawing, art);
        tell({ step: "ready" });
        return made;
      } catch (error) {
        tell({ step: "failed" });
        throw error;
      }
    }),
  );

  const posters: Made[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") posters.push(result.value);
    else console.error("One poster failed:", result.reason);
  }
  if (posters.length === 0) throw new Error("No poster could be made.");
  return posters;
}

/** Draws a finished poster again from its program. Claude isn't asked. */
export async function redrawPoster(input: Pictures, code: string) {
  const art = await readArt(input);
  return (await finish({ ...(await drawPoster(code, art)), code }, art)).image;
}

/** The pictures and size of a poster that already has a layout. */
async function readArt(input: Pictures): Promise<Art> {
  const { photos, logo } = await readPictures(input);
  return {
    photos: photos.map((photo) => toDataUrl(photo.data, "jpeg")),
    cuts: photos.map(({ cut }) => (cut ? toDataUrl(cut.data, "png") : "")),
    logo,
    logoPosition: input.choices.logoPosition,
    size: findSize(input.choices),
    isNew: false,
  };
}

/** The last two checks. When they fail or make it worse, the poster stays as it was. */
async function polish(
  drawing: Drawing,
  brief: string,
  rest: { art: Art; signal: AbortSignal; tell: (step: Step) => void },
) {
  try {
    const better = await askClaude({
      ...rest,
      content: [
        pictureBlock(await smallCopy(drawing.poster)),
        { type: "text", text: buildPolishPrompt(brief, drawing.code, drawing.problems) },
      ],
      code: drawing.code,
      polish: true,
    });
    return better.problems.length <= drawing.problems.length ? better : drawing;
  } catch (error) {
    console.warn(
      "The last checks were skipped:",
      error instanceof Error ? error.message.slice(0, 300) : error,
    );
    return drawing;
  }
}

/** Changes one poster: Claude sees it and repairs parts of its program. */
export async function editPoster(
  input: Pictures & { edit: Edit },
  report: Report,
) {
  const { code, wish } = input.edit;
  // Not new: someone who wants one change doesn't want another layout.
  const art = await readArt(input);
  // The program comes from the browser, so it runs in the sandbox like any other.
  const now = await drawPoster(code, art);
  const edited = await askClaude({
    content: [
      pictureBlock(await smallCopy(now.poster)),
      { type: "text", text: buildEditPrompt(code, wish, art.size) },
    ],
    art,
    code,
    signal: AbortSignal.timeout(maxTime),
    tell: (step) => report({ poster: 0, ...step } as Progress),
  });
  return finish(edited, art);
}

/** Runs the program and makes sure that all text can be read. */
async function drawPoster(code: string, art: Art): Promise<Picture> {
  const drawn = await runDrawing(code, art.photos.length, art.size);
  const poster = await renderPoster(drawn.svg, art);
  const logoBox = art.logo
    ? { ...logoSpot(art.logoPosition, art.size), w: logoSize, h: logoSize }
    : null;
  const problems = [
    ...findOverlaps(drawn.svg, drawn.placed, art.size, logoBox),
    ...(art.isNew ? findEmpty(drawn.svg, drawn.placed, art.size, logoBox) : []),
  ];
  const colors = await findBetterColors(poster, drawn.texts);
  if (Object.keys(colors).length === 0) return { poster, svg: drawn.svg, problems };
  const better = await runDrawing(code, art.photos.length, art.size, colors);
  return { poster: await renderPoster(better.svg, art), svg: better.svg, problems };
}

async function logoCode(file: File, choices: SavedChoices) {
  const png = await sharp(await file.arrayBuffer())
    .resize(600, 600, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  const { x, y } = logoSpot(choices.logoPosition, findSize(choices));
  const side = choices.logoPosition.endsWith("left") ? "xMin" : "xMax";
  return `<image href="${toDataUrl(png, "png")}" x="${x}" y="${y}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="${side}YMid meet" opacity="${choices.logoOpacity / 100}"/>`;
}

/**
 * A chat with Claude: it draws, sees the poster, and fixes it until it is happy
 * or has no fixes left. When it stops before it drew anything, it gets one more
 * chance. The error says why there is no drawing.
 */
async function askClaude(input: {
  content: BetaContentBlockParam[];
  art: Art;
  /** The program to change, for an edit. */
  code?: string;
  /** Only the last two checks. */
  polish?: boolean;
  signal: AbortSignal;
  tell: (step: Step) => void;
}): Promise<Drawing> {
  const startedAt = Date.now();
  let code = input.code ?? "";
  const rounds = input.polish ? polishFixes : maxFixes + 1;
  let fixesLeft = rounds;
  /** A new poster keeps time for the last two checks. */
  const saveTime = input.art.isNew && !input.polish;
  /** Why Claude stopped, or what was wrong with its last program. */
  let stopped = "";
  let mistake = "";
  const done: Drawing[] = [];

  async function draw(next: string): Promise<BetaToolResultContentBlockParam[]> {
    if (typeof next !== "string") throw new Error("The program is missing.");
    // Keep it when it fails too, so Claude can repair it with a small change.
    code = next;
    try {
      done.push({ ...(await drawPoster(next, input.art)), code: next });
    } catch (error) {
      input.tell({ step: "repairing" });
      // Claude gets this too, and repairs it: that costs another request.
      mistake = error instanceof Error ? error.message.slice(0, 300) : String(error);
      console.warn("A drawing failed:", mistake);
      throw error;
    }
    const { poster, problems } = done[done.length - 1];
    input.tell({
      step: "looking",
      image: await previewOf(poster),
      mistakes: problems.length,
    });
    const measured =
      problems.length > 0
        ? `\nThe app measured these mistakes:\n${problems.map((p) => `- ${p}`).join("\n")}`
        : "";
    return [
      pictureBlock(await smallCopy(poster)),
      {
        type: "text",
        text: `This is the poster now. Look at it closely. Fixes left: ${fixesLeft}.${measured}`,
      },
    ];
  }

  const tools = [
    betaTool({
      name: "draw_poster",
      description:
        "Runs a JavaScript program that returns the poster made with the kit, and shows the poster.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "The complete program." },
        },
        required: ["code"],
        additionalProperties: false,
      },
      eager_input_streaming: true,
      run: (args) => draw(args.code),
    }),
    betaTool({
      name: "change_drawing",
      description:
        "Changes parts of the last program, runs it again and shows the poster. To fix what looks wrong, or to repair a program that didn't run.",
      inputSchema: {
        type: "object",
        properties: {
          changes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                find: {
                  type: "string",
                  description: "Exact text that is in the program once.",
                },
                replace: { type: "string" },
              },
              required: ["find", "replace"],
              additionalProperties: false,
            },
          },
        },
        required: ["changes"],
        additionalProperties: false,
      },
      eager_input_streaming: true,
      run: (args) => {
        let next = code;
        for (const { find, replace } of args.changes) {
          const parts = next.split(find);
          if (!find || parts.length !== 2) {
            console.warn("A change didn't fit the program.");
            throw new Error(
              `Nothing was changed. This text is in the program ${parts.length - 1} times instead of once: ${find}`,
            );
          }
          next = parts.join(replace);
        }
        return draw(next);
      },
    }),
  ];

  async function chat(note?: string) {
    const tooSlow = new AbortController();
    let told = 0;
    // The second try has no limit: there is no third one.
    let timer = setTimeout(() => !note && told === 0 && tooSlow.abort(), maxFirst);
    const runner = new Anthropic().beta.messages.toolRunner(
      {
        model,
        max_tokens: 32000,
        // With more, it thinks until its answer is full. Looking and fixing helps more.
        output_config: { effort: "low" },
        // When Claude's safety check declines by mistake, another model tries.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thread: false,
        system: systemPrompt,
        tools,
        messages: [
          {
            role: "user",
            // Every fix sends all of this again: from the cache it is much cheaper.
            content: [
              ...input.content.map((block, i) =>
                i === input.content.length - 1
                  ? { ...block, cache_control: { type: "ephemeral" } }
                  : block,
              ),
              ...(note ? [{ type: "text", text: note }] : []),
            ] as BetaContentBlockParam[],
          },
        ],
        max_iterations: rounds,
        stream: true,
      },
      { signal: AbortSignal.any([input.signal, tooSlow.signal]) },
    );
    input.tell({ step: "thinking" });
    try {
      for await (const turn of runner) {
        turn.on("inputJson", (_, args) => {
          // Not every letter: twice a second is enough to see it move.
          if (Date.now() - told < 500) return;
          told = Date.now();
          input.tell({ step: "writing", code: endOf(args) });
        });
        const { model: used, stop_reason, usage } = await turn.finalMessage();
        console.info(
          `Claude (${used}): ${stop_reason}, ${usage.input_tokens} in, ${usage.cache_read_input_tokens ?? 0} from cache, ${usage.cache_creation_input_tokens ?? 0} to cache, ${usage.output_tokens} out`,
        );
        stopped = stop_reason ?? "no reason";
        // A program that was cut off can't run. The chat ends here.
        if (stop_reason !== "tool_use") break;
        clearTimeout(timer);
        if (saveTime) {
          const left = maxFixing - (Date.now() - startedAt);
          timer = setTimeout(() => done.length > 0 && tooSlow.abort(), left);
        }
        fixesLeft--;
        // Draws now, also after the last fix.
        await runner.generateToolResponse();
        if (saveTime && done.length > 0 && Date.now() - startedAt > lastFix) break;
      }
    } catch (error) {
      if (!tooSlow.signal.aborted || input.signal.aborted) throw error;
      stopped = "too slow";
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    await chat();
    const cutOff = stopped === "max_tokens" || stopped === "too slow";
    const nothing =
      done.length === 0 &&
      // In the last checks, no drawing can also mean that it is good already.
      (cutOff || (!input.polish && stopped !== "tool_use" && stopped !== "refusal"));
    if (nothing && Date.now() - startedAt < maxWait) {
      console.warn(`Claude drew nothing (${stopped}). It gets one more chance.`);
      await chat(
        cutOff
          ? `Your last answer was too long and was cut off, so nothing was drawn. Take the first good idea and call the tool now, with ${input.polish ? "only the most important changes" : "a program of at most 8,000 characters"}.`
          : "Your last answer had no program, so there is no poster yet. Call the tool now.",
      );
    }
  } catch (error) {
    if (done.length === 0) throw error;
    // Too slow or too busy for another fix: the last version is still good to have.
    console.warn(
      "A poster has fewer fixes:",
      error instanceof Error ? error.message.slice(0, 300) : error,
    );
  }
  if (done.length === 0) {
    throw new Error(`Claude didn't finish a drawing: ${stopped}. ${mistake}`.trim());
  }
  // The one with the fewest mistakes, and the newest of those.
  return done.reduce((best, next) =>
    best.problems.length < next.problems.length ? best : next,
  );
}

/** The last lines of what Claude is writing for one of its tools. */
function endOf(args: unknown) {
  const { code, changes } = (args ?? {}) as {
    code?: unknown;
    changes?: { replace?: unknown }[];
  };
  const text = code ?? (Array.isArray(changes) ? changes.at(-1)?.replace : "");
  return typeof text === "string" ? text.slice(-400) : "";
}

async function toJpeg(poster: Buffer) {
  let quality = 90;
  let small = await sharp(poster).jpeg({ quality }).toBuffer();
  while (small.length > maxPosterSize && quality > 50) {
    quality -= 10;
    small = await sharp(poster).jpeg({ quality }).toBuffer();
  }
  return small;
}

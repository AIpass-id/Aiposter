import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages";
import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import sharp from "sharp";
import { findBetterColors, renderPoster, runDrawing } from "@/lib/draw";
import { findSize, type PosterSize } from "@/data/sizes";
import type { Edit } from "@/lib/edit";
import {
  buildCheckPrompt,
  buildEditPrompt,
  buildPrompt,
  logoSize,
  logoSpot,
  photoMark,
  systemPrompt,
} from "@/lib/prompt";
import type { SavedChoices } from "@/types";

const model = "claude-opus-5-6";
/** Drawing needs one request. The others are to repair a program that didn't run. */
const drawRequests = 3;
/** After the drawing, this many fresh Claudes look at it, each after the other. */
const checks = 2;
const checkRequests = 2;
/** Claude stops here, so there is time left to finish (see maxDuration). */
const maxTime = 230_000;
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
type Art = { photos: string[]; logo: string; size: PosterSize };
type Drawing = { poster: Buffer; code: string };
/** The poster as a data URL, and the program that drew it. */
type Made = { image: string; code: string };

const finish = async ({ poster, code }: Drawing): Promise<Made> => ({
  image: toDataUrl(await toJpeg(poster), "jpeg"),
  code,
});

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

async function readPictures({ choices, photos, logo }: Pictures) {
  const size = photos.length > 1 ? 1200 : 1600;
  return {
    photos: await Promise.all(
      photos.map(async (photo) =>
        sharp(await photo.arrayBuffer())
          .rotate()
          .resize(size, size, { fit: "inside", withoutEnlargement: true })
          .flatten({ background: "#fff" })
          .jpeg({ quality: 90 })
          .toBuffer({ resolveWithObject: true }),
      ),
    ),
    logo: logo ? await logoCode(logo, choices) : "",
  };
}

/**
 * Makes the posters as data URLs. For each poster one Claude writes a program
 * that draws it, a second one looks at the result and fixes it, and a third one
 * does the same with the second version. When some posters fail, the others are
 * still returned.
 */
export async function makePosters(input: Pictures) {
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
    logo,
    size: findSize(choices.size),
  };
  const results = await Promise.allSettled(
    Array.from({ length: choices.count }, async (_, variation) => {
      const brief = buildPrompt(
        { ...choices, showLogo: logo !== "" },
        photos.map((photo) => photo.info),
        variation,
      );
      const first = await askClaude({
        content: [
          ...small.flatMap((photo, i) => [
            { type: "text" as const, text: `${photoMark(i)}:` },
            pictureBlock(photo),
          ]),
          { type: "text", text: brief },
        ],
        art,
        requests: drawRequests,
        signal,
      });
      if (!first) throw new Error("Claude didn't finish a drawing.");
      return finish(await checkPoster(first, { brief, art, signal }));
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

/** Each time a new Claude, which didn't make the version it looks at. */
async function checkPoster(
  drawing: Drawing,
  input: { brief: string; art: Art; signal: AbortSignal },
) {
  let best = drawing;
  for (let i = 0; i < checks; i++) {
    try {
      const fixed = await askClaude({
        content: [
          pictureBlock(await smallCopy(best.poster)),
          { type: "text", text: buildCheckPrompt(input.brief, best.code) },
        ],
        art: input.art,
        code: best.code,
        requests: checkRequests,
        signal: input.signal,
      });
      // Nothing was drawn when nothing was wrong.
      if (fixed) best = fixed;
    } catch (error) {
      // Too slow or too busy to check: the last version is still good to have.
      console.warn(
        "A poster wasn't checked:",
        error instanceof Error ? error.message.slice(0, 300) : error,
      );
    }
  }
  return best;
}

/** Changes one poster: Claude sees it and repairs parts of its program. */
export async function editPoster(input: Pictures & { edit: Edit }) {
  const { code, wish } = input.edit;
  const { photos, logo } = await readPictures(input);
  const art: Art = {
    photos: photos.map((photo) => toDataUrl(photo.data, "jpeg")),
    logo,
    size: findSize(input.choices.size),
  };
  // The program comes from the browser, so it runs in the sandbox like any other.
  const now = await drawPoster(code, art);
  const edited = await askClaude({
    content: [
      pictureBlock(await smallCopy(now)),
      { type: "text", text: buildEditPrompt(code, wish, art.size) },
    ],
    art,
    code,
    requests: drawRequests,
    signal: AbortSignal.timeout(maxTime),
  });
  if (!edited) throw new Error("Claude didn't make the change.");
  return finish(edited);
}

/** Runs the program and makes sure that all text can be read. */
async function drawPoster(code: string, art: Art) {
  const drawn = await runDrawing(code, art.photos.length, art.size);
  const picture = await renderPoster(drawn.svg, art);
  const colors = await findBetterColors(picture, drawn.texts);
  if (Object.keys(colors).length === 0) return picture;
  const better = await runDrawing(code, art.photos.length, art.size, colors);
  return renderPoster(better.svg, art);
}

async function logoCode(file: File, choices: SavedChoices) {
  const png = await sharp(await file.arrayBuffer())
    .resize(600, 600, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  const { x, y } = logoSpot(
    choices.logoPosition,
    findSize(choices.size),
  );
  const side = choices.logoPosition.endsWith("left") ? "xMin" : "xMax";
  return `<image href="${toDataUrl(png, "png")}" x="${x}" y="${y}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="${side}YMid meet" opacity="${choices.logoOpacity / 100}"/>`;
}

/** One chat with Claude, until a drawing works. null when it drew nothing. */
async function askClaude(input: {
  content: BetaContentBlockParam[];
  art: Art;
  /** The program to change, for a check or an edit. */
  code?: string;
  /** The most requests of this chat. */
  requests: number;
  signal: AbortSignal;
}): Promise<Drawing | null> {
  let code = input.code ?? "";
  const done: Drawing[] = [];

  async function draw(next: string) {
    if (typeof next !== "string") throw new Error("The program is missing.");
    // Keep it when it fails too, so Claude can repair it with a small change.
    code = next;
    try {
      const poster = await drawPoster(next, input.art);
      done.push({ poster, code: next });
    } catch (error) {
      // Claude gets this too, and repairs it: that costs another request.
      console.warn(
        "A drawing failed:",
        error instanceof Error ? error.message.slice(0, 300) : error,
      );
      throw error;
    }
    return "The poster is ready.";
  }

  const tools = [
    betaTool({
      name: "draw_poster",
      description:
        "Runs a JavaScript program that returns the poster made with the kit.",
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
        "Changes parts of the last program and runs it again. For an edit, to fix what looks wrong, or to repair a program that didn't run.",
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

  const runner = new Anthropic().beta.messages.toolRunner(
    {
      model,
      max_tokens: 32000,
      output_config: { effort: "medium" },
      // When Claude's safety check declines by mistake, another model tries.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thread: false,
      system: systemPrompt,
      tools,
      messages: [
        {
          role: "user",
          content: input.content,
        },
      ],
      max_iterations: input.requests,
      stream: true,
    },
    { signal: input.signal },
  );
  for await (const turn of runner) {
    const { model: used, stop_reason, usage } = await turn.finalMessage();
    console.info(
      `Claude (${used}): ${stop_reason}, ${usage.input_tokens} in, ${usage.cache_read_input_tokens ?? 0} from cache, ${usage.cache_creation_input_tokens ?? 0} to cache, ${usage.output_tokens} out`,
    );
    // Draws now. When that worked, nothing is left to ask this Claude.
    await runner.generateToolResponse();
    if (done.length > 0) break;
  }
  return done.at(-1) ?? null;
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

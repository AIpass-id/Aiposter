import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages";
import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import sharp from "sharp";
import { findBetterColors, renderPoster, runDrawing } from "@/lib/draw";
import type { Edit } from "@/lib/edit";
import {
  buildEditPrompt,
  buildPrompt,
  logoSize,
  logoSpot,
  photoMark,
  systemPrompt,
} from "@/lib/prompt";
import type { SavedChoices } from "@/types";

const model = "claude-opus-5-6";
/** One is enough when the drawing works. The others are to repair a program that didn't run. */
const maxRequests = 3;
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

/** The poster as a data URL, and the program that drew it. */
type Made = { image: string; code: string };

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
 * Makes the posters. Claude writes a program that draws the
 * poster, once, and doesn't look at the result. When some posters fail, the
 * others are still returned.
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
  const results = await Promise.allSettled(
    Array.from({ length: choices.count }, (_, variation) =>
      makePoster({
        content: [
          ...small.flatMap((photo, i) => [
            { type: "text" as const, text: `${photoMark(i)}:` },
            pictureBlock(photo),
          ]),
          {
            type: "text",
            text: buildPrompt(
              { ...choices, showLogo: logo !== "" },
              photos.map((photo) => photo.info),
              variation,
            ),
          },
        ],
        photos: photos.map((photo) => toDataUrl(photo.data, "jpeg")),
        logo,
        signal,
      }),
    ),
  );

  const posters: Made[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") posters.push(result.value);
    else console.error("One poster failed:", result.reason);
  }
  if (posters.length === 0) throw new Error("No poster could be made.");
  return posters;
}

/** Changes one poster: Claude sees it and repairs parts of its program. */
export async function editPoster(input: Pictures & { edit: Edit }) {
  const { code, wish } = input.edit;
  const { photos, logo } = await readPictures(input);
  const links = photos.map((photo) => toDataUrl(photo.data, "jpeg"));
  // The program comes from the browser, so it runs in the sandbox like any other.
  const now = await drawPoster(code, links, logo);
  const small = await sharp(now).resize(720).jpeg({ quality: 85 }).toBuffer();
  return makePoster({
    content: [
      pictureBlock(small),
      { type: "text", text: buildEditPrompt(code, wish) },
    ],
    photos: links,
    logo,
    code,
    signal: AbortSignal.timeout(maxTime),
  });
}

/** Runs the program and makes sure that all text can be read. */
async function drawPoster(code: string, photos: string[], logo: string) {
  const options = { photos, logo, width: 1080 };
  const drawn = await runDrawing(code, photos.length);
  const picture = await renderPoster(drawn.svg, options);
  const colors = await findBetterColors(picture, drawn.texts);
  if (Object.keys(colors).length === 0) return picture;
  const better = await runDrawing(code, photos.length, colors);
  return renderPoster(better.svg, options);
}

async function logoCode(file: File, choices: SavedChoices) {
  const png = await sharp(await file.arrayBuffer())
    .resize(600, 600, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  const { x, y } = logoSpot(choices.logoPosition);
  const side = choices.logoPosition.endsWith("left") ? "xMin" : "xMax";
  return `<image href="${toDataUrl(png, "png")}" x="${x}" y="${y}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="${side}YMid meet" opacity="${choices.logoOpacity / 100}"/>`;
}

async function makePoster(input: {
  content: BetaContentBlockParam[];
  photos: string[];
  logo: string;
  /** The program to change, for an edit. */
  code?: string;
  signal: AbortSignal;
}): Promise<Made> {
  let code = input.code ?? "";
  let poster: Buffer | null = null;

  async function draw(next: string) {
    if (typeof next !== "string") throw new Error("The program is missing.");
    // Keep it when it fails too, so Claude can repair it with a small change.
    code = next;
    try {
      poster = await drawPoster(next, input.photos, input.logo);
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
        "Changes parts of the last program and runs it again. For an edit, or to repair a program that didn't run.",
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
      max_iterations: maxRequests,
      stream: true,
    },
    { signal: input.signal },
  );
  for await (const turn of runner) {
    const { model: used, stop_reason, usage } = await turn.finalMessage();
    console.info(
      `Claude (${used}): ${stop_reason}, ${usage.input_tokens} in, ${usage.cache_read_input_tokens ?? 0} from cache, ${usage.cache_creation_input_tokens ?? 0} to cache, ${usage.output_tokens} out`,
    );
    // Draws now. When that worked, nothing is left to ask Claude.
    await runner.generateToolResponse();
    if (poster) break;
  }
  if (!poster) throw new Error("Claude didn't finish a drawing.");
  return { image: toDataUrl(await toJpeg(poster), "jpeg"), code };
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

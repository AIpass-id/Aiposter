import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import sharp from "sharp";
import { findTextProblems, renderPoster, runDrawing } from "@/lib/draw";
import {
  buildPrompt,
  logoSize,
  logoSpot,
  photoMark,
  systemPrompt,
} from "@/lib/prompt";
import type { SavedChoices } from "@/types";

const model = "claude-opus-5-6";
/** Drawing once and fixing twice. Higher is nicer, slower and costs more. */
const maxDrawings = 3;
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

/**
 * Makes the posters as data URLs. Claude writes a program that draws the
 * poster, sees the result, and fixes what is wrong. When some posters fail,
 * the others are still returned.
 */
export async function makePosters(input: {
  choices: SavedChoices;
  /** In the same order as choices.products. */
  photos: File[];
  logo: File | null;
}) {
  const { choices } = input;
  const size = input.photos.length > 1 ? 1200 : 1600;
  const photos = await Promise.all(
    input.photos.map(async (photo) =>
      sharp(await photo.arrayBuffer())
        .rotate()
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#fff" })
        .jpeg({ quality: 90 })
        .toBuffer({ resolveWithObject: true }),
    ),
  );
  const logo = input.logo && (await logoCode(input.logo, choices));

  const signal = AbortSignal.timeout(maxTime);
  const results = await Promise.allSettled(
    Array.from({ length: choices.count }, (_, variation) =>
      makePoster({
        prompt: buildPrompt(
          { ...choices, showLogo: logo !== null },
          photos.map((photo) => photo.info),
          variation,
        ),
        photos: photos.map((photo) => photo.data),
        logo: logo ?? "",
        signal,
      }),
    ),
  );

  const images: string[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") images.push(result.value);
    else console.error("One poster failed:", result.reason);
  }
  if (images.length === 0) throw new Error("No poster could be made.");
  return images;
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
  prompt: string;
  photos: Buffer[];
  logo: string;
  signal: AbortSignal;
}) {
  const photos = input.photos.map((photo) => toDataUrl(photo, "jpeg"));
  // Claude looks at small copies: they cost fewer tokens. The poster gets the real ones.
  const small = await Promise.all(
    input.photos.map((photo) =>
      sharp(photo)
        .resize(900, 900, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer(),
    ),
  );
  let code = "";
  let drawings = 0;
  /** The newest drawing that worked. */
  let svg: string | null = null;

  async function draw(next: string) {
    if (drawings >= maxDrawings) return "No drawings left. Reply with: done.";
    // Keep it when it fails too, so Claude can repair it with a small change.
    code = next;
    const { svg: drawn, texts } = await runDrawing(next, photos.length);
    const picture = await renderPoster(drawn, {
      photos,
      logo: input.logo,
      width: 720,
    });
    const problems = await findTextProblems(picture, texts);
    const preview = await sharp(picture).jpeg({ quality: 85 }).toBuffer();
    svg = drawn;
    drawings++;
    return [
      {
        type: "image" as const,
        source: {
          type: "base64" as const,
          media_type: "image/jpeg" as const,
          data: preview.toString("base64"),
        },
      },
      {
        type: "text" as const,
        text: [
          `This is the poster now. Drawings left: ${maxDrawings - drawings}.`,
          ...problems,
        ].join("\n"),
      },
    ];
  }

  const tools = [
    betaTool({
      name: "draw_poster",
      description:
        "Runs a JavaScript program that returns the poster made with the kit, and shows the result as a picture. Use it for the first drawing.",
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
        "Replaces parts of the last program, runs it again and shows the new picture. Put all the fixes in one call.",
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

  try {
    const runner = new Anthropic().beta.messages.toolRunner(
      {
        model,
        max_tokens: 32000,
        output_config: { effort: "medium" },
        // When Claude's safety check declines by mistake, another model tries.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thread: false,
        // The photo and the program are sent again each turn: this makes it cheap.
        cache_control: { type: "ephemeral" },
        system: systemPrompt,
        tools,
        messages: [
          {
            role: "user",
            content: [
              ...small.flatMap((photo, i) => [
                { type: "text" as const, text: `${photoMark(i)}:` },
                {
                  type: "image" as const,
                  source: {
                    type: "base64" as const,
                    media_type: "image/jpeg" as const,
                    data: photo.toString("base64"),
                  },
                },
              ]),
              { type: "text", text: input.prompt },
            ],
          },
        ],
        // Room for two programs that didn't run.
        max_iterations: maxDrawings + 2,
        stream: true,
      },
      { signal: input.signal },
    );
    for await (const turn of runner) {
      const { model: used, stop_reason, usage } = await turn.finalMessage();
      console.info(
        `Claude (${used}): ${stop_reason}, ${usage.input_tokens} in, ${usage.cache_read_input_tokens ?? 0} from cache, ${usage.cache_creation_input_tokens ?? 0} to cache, ${usage.output_tokens} out`,
      );
      // Draws now. After the last drawing nothing is left to ask Claude.
      await runner.generateToolResponse();
      if (drawings >= maxDrawings) break;
    }
  } catch (error) {
    // Out of time or no connection: a drawing that worked is still good.
    if (!svg) throw error;
    console.warn("Claude stopped early, using the last drawing:", error);
  }
  if (!svg) throw new Error("Claude didn't finish a drawing.");

  const poster = await renderPoster(svg, { photos, logo: input.logo, width: 1080 });
  return toDataUrl(await toJpeg(poster), "jpeg");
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

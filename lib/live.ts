import "server-only";
import { after } from "next/server";
import { liveType, type LiveLine, type Progress } from "@/lib/progress";

/** So the connection isn't closed while Claude is thinking. */
const beat = 10_000;

export const wantsLive = (request: Request) =>
  request.headers.get("accept") === liveType;

/**
 * An answer in parts: one line of JSON for each step, and the result as the
 * last line. The work goes on when the visitor leaves, so it is still counted
 * and saved.
 */
export function replyLive(
  work: (report: (progress: Progress) => void) => Promise<object>,
) {
  const encoder = new TextEncoder();
  let open = true;
  let finished: Promise<void> | undefined;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (line?: LiveLine) => {
        if (open) controller.enqueue(encoder.encode(`${line ? JSON.stringify(line) : ""}\n`));
      };
      const timer = setInterval(() => send(), beat);
      finished = work((progress) => send({ progress }))
        .then(
          (result) => send({ result }),
          (error) => {
            console.error("A live answer failed:", error);
            send({ result: { error: "Something went wrong. Please try again." } });
          },
        )
        .finally(() => {
          clearInterval(timer);
          if (open) controller.close();
          open = false;
        });
    },
    cancel() {
      open = false;
    },
  });
  after(() => finished);
  return new Response(body, {
    headers: {
      "Content-Type": liveType,
      // no-transform: packing it would hold the steps back.
      "Cache-Control": "private, no-store, no-transform",
    },
  });
}

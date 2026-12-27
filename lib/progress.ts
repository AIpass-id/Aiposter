/** What the server tells the browser while posters are made. */
export type Progress = { poster: number } & (
  | { step: "thinking" }
  /** "code" is the end of the program that Claude is writing now. */
  | { step: "writing"; code: string }
  /** A version is drawn, and Claude looks at it. */
  | { step: "looking"; image: string; mistakes: number }
  /** The program had an error, so there is no picture. */
  | { step: "repairing" }
  | { step: "ready" }
  | { step: "failed" }
);

export type LiveLine = { progress: Progress } | { result: object };

export const liveType = "application/x-ndjson";

/** One poster while it is being made. */
export type Draft = {
  step: "waiting" | Progress["step"];
  code: string;
  /** Every version so far, oldest first. */
  versions: { image: string; mistakes: number }[];
};

export const newDraft: Draft = { step: "waiting", code: "", versions: [] };

export function addProgress(draft: Draft, progress: Progress): Draft {
  const next = { ...draft, step: progress.step };
  // Empty at the start of a new version: the old lines stay until then.
  if (progress.step === "writing" && progress.code) next.code = progress.code;
  if (progress.step === "looking") {
    const { image, mistakes } = progress;
    next.versions = [...draft.versions, { image, mistakes }];
  }
  return next;
}

/** One word, for the small pictures. */
export const stepNames: Record<Draft["step"], string> = {
  waiting: "Waiting",
  thinking: "Thinking",
  writing: "Drawing",
  looking: "Checking",
  repairing: "Repairing",
  ready: "Ready",
  failed: "Failed",
};

/** What is happening now, in words. */
export function describeDraft({ step, versions }: Draft): [title: string, text: string] {
  const count = versions.length;
  const mistakes = versions.at(-1)?.mistakes ?? 0;
  switch (step) {
    case "waiting":
      return ["Sending your photos", "The AI starts in a moment."];
    case "thinking":
      return ["Thinking of an idea", "The AI looks at your photos and choices."];
    case "writing":
      return count === 0
        ? ["Drawing version 1", "The AI writes the drawing, line by line."]
        : [`Drawing version ${count + 1}`, `The AI improves what it saw in version ${count}.`];
    case "looking":
      return [
        `Checking version ${count}`,
        mistakes > 0
          ? `Found ${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"} to fix.`
          : "The AI looks at its own poster.",
      ];
    case "repairing":
      return ["Repairing the drawing", "This version didn't work, so the AI tries again."];
    case "ready":
      return ["Ready", "The best version is picked."];
    case "failed":
      return ["This one didn't work", "It is left out."];
  }
}

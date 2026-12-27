import { useSyncExternalStore } from "react";

import { addProgress, newDraft, type Draft, type Progress } from "@/lib/progress";

/** The posters that are being made now. Shared by Generate and My posters. */
type Making = {
  busy: boolean;
  /** How many times it finished, so My posters knows when to load again. */
  finished: number;
  /** What went wrong the last time, or "". */
  problem: string;
  /** One for each poster, with every step so far. */
  drafts: Draft[];
  startedAt: number;
};

const nothing: Making = { busy: false, finished: 0, problem: "", drafts: [], startedAt: 0 };
let making = nothing;
const listeners = new Set<() => void>();

function set(values: Partial<Making>) {
  making = { ...making, ...values };
  listeners.forEach((listener) => listener());
}

export const startMaking = (count: number) =>
  set({
    busy: true,
    problem: "",
    drafts: Array<Draft>(count).fill(newDraft),
    startedAt: Date.now(),
  });
export const continueMaking = (progress: Progress) =>
  set({
    drafts: making.drafts.map((draft, i) =>
      i === progress.poster ? addProgress(draft, progress) : draft,
    ),
  });
export const finishMaking = (problem: string) =>
  set({ busy: false, finished: making.finished + 1, problem });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMaking() {
  return useSyncExternalStore(
    subscribe,
    () => making,
    () => nothing,
  );
}

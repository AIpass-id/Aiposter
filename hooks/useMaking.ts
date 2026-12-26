import { useSyncExternalStore } from "react";

/** The posters that are being made now. Shared by Generate and My posters. */
type Making = {
  busy: boolean;
  /** How many times it finished, so My posters knows when to load again. */
  finished: number;
  /** What went wrong the last time, or "". */
  problem: string;
};

const nothing: Making = { busy: false, finished: 0, problem: "" };
let making = nothing;
const listeners = new Set<() => void>();

function set(values: Partial<Making>) {
  making = { ...making, ...values };
  listeners.forEach((listener) => listener());
}

export const startMaking = () => set({ busy: true, problem: "" });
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

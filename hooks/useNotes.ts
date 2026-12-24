import { useSyncExternalStore } from "react";
import type { Note } from "@/types";

const KEY = "ai-poster-notes";
const none: Note[] = [];
const listeners = new Set<() => void>();
let cache: Note[] | null = null;

function read(): Note[] {
  if (!cache) {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      cache = Array.isArray(saved) ? (saved as Note[]) : none;
    } catch {
      cache = none;
    }
  }
  return cache;
}

function write(notes: Note[]) {
  cache = notes;
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch {
    // Storage is full or blocked: the notes stay until the page closes.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // Another tab changed the notes.
  const onStorage = () => {
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Notes, saved in this browser only. Newest first. */
export function useNotes() {
  const notes = useSyncExternalStore(subscribe, read, () => none);
  return {
    notes,
    add(title: string, caption: string) {
      const createdAt = Date.now();
      const id = `${createdAt}-${Math.random().toString(36).slice(2, 8)}`;
      write([{ id, title, caption, createdAt }, ...read()]);
    },
    remove(id: string) {
      write(read().filter((note) => note.id !== id));
    },
    removeAll() {
      write(none);
    },
  };
}

"use client";

import { useState } from "react";
import { useNotes } from "@/hooks/useNotes";
import { formatTime } from "@/lib/format";
import DeleteNotePopup from "./DeleteNotePopup";

export default function NoteList() {
  const { notes, remove, removeAll } = useNotes();
  /** A note id, "all", or null when nothing is being deleted. */
  const [deleting, setDeleting] = useState<string | null>(null);

  return (
    <section>
      <div className="flex items-center gap-2.5">
        <h2 className="text-xl leading-tight font-bold lg:text-[1.665rem]">
          Saved notes
        </h2>
        <span className="flex h-[1.625rem] min-w-[1.625rem] items-center justify-center rounded-full bg-tint px-2 text-[0.8125rem] font-semibold text-accent-dark">
          {notes.length}
        </span>
        {notes.length > 0 && (
          <button
            type="button"
            onClick={() => setDeleting("all")}
            className="ml-auto text-sm font-medium text-soft hover:text-ink"
          >
            Delete all
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-soft">Saved in this browser only.</p>
      <ul className="mt-4 border-line not-empty:border-t">
        {notes.map((note) => (
          <li
            key={note.id}
            className="flex animate-rise items-center gap-3 border-b border-line py-3"
          >
            <div className="min-w-0 flex-1 text-sm break-words">
              <h3 className="text-[0.9375rem] font-semibold lg:text-sm">
                {note.title}
              </h3>
              <p className="whitespace-pre-line">{note.caption}</p>
              <p className="mt-1 text-xs text-soft">{formatTime(note.createdAt)}</p>
            </div>
            <button
              type="button"
              aria-label={`Delete ${note.title}`}
              onClick={() => setDeleting(note.id)}
              className="py-2 text-sm font-medium text-soft hover:text-ink"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      {notes.length === 0 && (
        <p className="rounded-xl bg-page p-4 text-sm text-soft">
          No notes yet. Your saved notes will show here.
        </p>
      )}
      {deleting && (
        <DeleteNotePopup
          all={deleting === "all"}
          onClose={() => setDeleting(null)}
          onDelete={() => {
            if (deleting === "all") removeAll();
            else remove(deleting);
            setDeleting(null);
          }}
        />
      )}
    </section>
  );
}

import Link from "next/link";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Popup from "@/components/ui/Popup";
import { useNotes } from "@/hooks/useNotes";
import { formatTime } from "@/lib/format";
import type { Note } from "@/types";

export default function AddNotePopup({
  onDone,
  onClose,
}: {
  onDone: (note: Note) => void;
  onClose: () => void;
}) {
  const { notes } = useNotes();
  const [id, setId] = useState(notes[0]?.id);
  const note = notes.find((n) => n.id === id);

  return (
    <Popup
      title="Add note"
      text="The title becomes the headline and the caption becomes the tagline. You can still edit both."
      onClose={onClose}
    >
      {notes.length === 0 ? (
        <p className="rounded-xl bg-page p-4 text-sm">
          You have no notes yet.{" "}
          <Link href="/note" className="font-semibold text-accent-dark underline">
            Write one
          </Link>
        </p>
      ) : (
        <div className="-m-1 flex max-h-[50vh] flex-col gap-2 overflow-y-auto p-1">
          {notes.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={n.id === id}
              onClick={() => setId(n.id)}
              className={`shrink-0 rounded-xl border-[1.5px] px-3.5 py-3 text-left transition-colors ${
                n.id === id ? "border-accent bg-tint" : "border-transparent bg-page"
              }`}
            >
              <span className="flex justify-between gap-3">
                <span className="text-[0.9375rem] font-semibold">{n.title}</span>
                <span className="shrink-0 text-xs text-soft">
                  {formatTime(n.createdAt).split(",")[0]}
                </span>
              </span>
              <span className="mt-1 block text-sm whitespace-pre-line text-soft">
                {n.caption}
              </span>
            </button>
          ))}
        </div>
      )}
      <Button onClick={() => (note ? onDone(note) : onClose())}>
        {note ? "Done" : "Close"}
      </Button>
    </Popup>
  );
}

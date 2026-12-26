import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import type { StepProps } from "@/hooks/usePosterForm";
import AddNotePopup from "./AddNotePopup";

/** The text that is about the whole poster, not about one product. */
export default function PosterText({ choices, change }: StepProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="mt-2">
        <h3 className="text-lg leading-tight font-bold">Poster text</h3>
        <p className="mt-1 text-sm text-soft">
          Optional. Short words are easier to read.
        </p>
      </div>
      <Input
        label="Headline"
        placeholder="ex: Special Promo"
        maxLength={100}
        value={choices.headline}
        onValue={(headline) => change({ headline })}
      />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-[1.125rem]">
        <Input
          label="Tagline"
          placeholder="ex: Fresh every morning"
          maxLength={200}
          value={choices.tagline}
          onValue={(tagline) => change({ tagline })}
        />
        <Input
          label="Button CTA"
          placeholder="ex: Order Now"
          maxLength={40}
          value={choices.buttonText}
          onValue={(buttonText) => change({ buttonText })}
        />
      </div>
      <div className="flex gap-1">
        <Button variant="grey" onClick={() => setOpen(true)} className="min-w-0">
          <span className="truncate">
            {choices.noteTitle ? `Note: ${choices.noteTitle}` : "Add note?"}
          </span>
        </Button>
        {choices.noteTitle && (
          <Button variant="text" onClick={() => change({ noteTitle: null })}>
            Remove
          </Button>
        )}
      </div>
      {open && (
        <AddNotePopup
          onClose={() => setOpen(false)}
          onDone={(note) => {
            change({
              noteTitle: note.title,
              headline: note.title,
              tagline: note.caption.split("\n")[0],
            });
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

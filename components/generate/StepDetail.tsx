"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Input from "@/components/ui/Input";
import Title from "@/components/ui/Title";
import { events } from "@/data/events";
import type { StepProps } from "@/hooks/usePosterForm";
import AddNotePopup from "./AddNotePopup";

export default function StepDetail({ choices, change }: StepProps) {
  const [open, setOpen] = useState(false);
  const ideas = events.find((e) => e.name === choices.event)?.ideas ?? [];

  return (
    <>
      <Title
        title="Write the poster text"
        text="Short words are easier to read on a poster."
      />
      <Input
        label="Headline"
        placeholder="Klepon Pandan"
        value={choices.headline}
        onValue={(headline) => change({ headline })}
      />
      <div
        role="group"
        aria-label="Headline ideas"
        className="scroll-row -mt-2 flex gap-2 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 lg:flex-wrap"
      >
        {ideas.map((idea) => (
          <Chip
            key={idea}
            selected={choices.headline === idea}
            onClick={() => change({ headline: idea })}
          >
            {idea}
          </Chip>
        ))}
      </div>
      <Input
        label="Tagline"
        placeholder="Fresh every morning"
        value={choices.tagline}
        onValue={(tagline) => change({ tagline })}
      />
      <div className="grid grid-cols-2 gap-3 lg:gap-[1.125rem]">
        <Input
          label="Price"
          placeholder="Rp 15.000"
          value={choices.price}
          onValue={(price) => change({ price })}
        />
        <Input
          label="Button CTA"
          placeholder="Order Now"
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

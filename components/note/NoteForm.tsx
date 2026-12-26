"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Title from "@/components/ui/Title";
import { useNotes } from "@/hooks/useNotes";

export default function NoteForm() {
  const { add } = useNotes();
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        add(title.trim(), caption.trim());
        setTitle("");
        setCaption("");
      }}
    >
      <Title title="Add a note" text="Keep captions and promo ideas here." />
      <Input
        label="Title"
        placeholder="ex: Paket Hampers Lebaran"
        value={title}
        onValue={setTitle}
        required
      />
      <Input
        label="Caption"
        placeholder="ex: Promo details, prices or hashtags"
        rows={6}
        value={caption}
        onValue={setCaption}
      />
      <Button type="submit" className="lg:w-[10.4rem]">
        Save note
      </Button>
    </form>
  );
}

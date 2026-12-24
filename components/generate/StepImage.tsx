"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import FileButton from "@/components/ui/FileButton";
import PosterImage from "@/components/ui/PosterImage";
import Title from "@/components/ui/Title";
import type { StepProps } from "@/hooks/usePosterForm";
import { checkImage } from "@/lib/file";

export default function StepImage({ choices, change }: StepProps) {
  const [error, setError] = useState<string | null>(null);
  const { photo } = choices;

  function setPhoto(file: File | null) {
    const problem =
      file && checkImage(file, ["image/jpeg", "image/png"], "JPG or PNG");
    setError(problem);
    if (problem) return;
    if (photo) URL.revokeObjectURL(photo);
    change({ photo: file && URL.createObjectURL(file) });
  }

  return (
    <>
      <Title
        title="Add your product photo"
        text="A bright photo with the whole product in view works best."
      />
      <PosterImage
        src={photo}
        label="Your image"
        className="h-[18.75rem] w-full rounded-[0.875rem] lg:h-[17rem]"
      />
      <div className="flex flex-wrap items-center gap-1">
        <FileButton accept="image/jpeg,image/png" onFile={setPhoto}>
          {photo ? "Replace photo" : "Add photo"}
        </FileButton>
        {photo && (
          <Button variant="text" onClick={() => setPhoto(null)}>
            Remove
          </Button>
        )}
        <p className="text-[0.8125rem] text-soft max-lg:mt-2 max-lg:w-full lg:ml-auto">
          JPG or PNG, up to 5 MB
        </p>
      </div>
      <p role="alert" className="text-sm text-accent-dark empty:hidden">
        {error}
      </p>
    </>
  );
}

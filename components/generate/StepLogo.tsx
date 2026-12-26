"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import FileButton from "@/components/ui/FileButton";
import PosterImage from "@/components/ui/PosterImage";
import Slider from "@/components/ui/Slider";
import Title from "@/components/ui/Title";
import Toggle from "@/components/ui/Toggle";
import { positions } from "@/data/options";
import type { StepProps } from "@/hooks/usePosterForm";
import { checkImage } from "@/lib/file";

export default function StepLogo({ choices, change }: StepProps) {
  const [error, setError] = useState<string | null>(null);
  const { logo } = choices;

  function setLogo(file: File | null) {
    const problem =
      file && checkImage(file, ["image/png", "image/svg+xml"], "PNG or SVG");
    setError(problem);
    if (problem) return;
    if (logo) URL.revokeObjectURL(logo);
    change({ logo: file && URL.createObjectURL(file) });
  }

  return (
    <>
      <Title
        title="Add your logo"
        text="You can skip this step if you don't have one."
      />
      <div>
        <Toggle
          label="Show logo on the poster"
          checked={choices.showLogo}
          onChange={(showLogo) => change({ showLogo })}
        />
      </div>
      {choices.showLogo && (
        <>
          <div className="flex items-center gap-1">
            {logo && (
              <PosterImage src={logo} label="Your logo" className="mr-2 size-11 rounded-lg" />
            )}
            <FileButton
              accept="image/png,image/svg+xml"
              onFiles={([file]) => setLogo(file)}
            >
              {logo ? "Replace logo" : "Upload logo"}
            </FileButton>
            {logo && (
              <Button variant="text" onClick={() => setLogo(null)}>
                Remove
              </Button>
            )}
            <p className="ml-auto text-sm text-soft">PNG or SVG</p>
          </div>
          <p role="alert" className="text-sm text-accent-dark empty:hidden">
            {error}
          </p>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Position</h3>
            <div className="flex flex-wrap gap-2">
              {positions.map((name) => (
                <Chip
                  key={name}
                  selected={choices.logoPosition === name}
                  onClick={() => change({ logoPosition: name })}
                >
                  {name}
                </Chip>
              ))}
            </div>
          </div>
          <Slider
            label="Opacity"
            value={choices.logoOpacity}
            onChange={(logoOpacity) => change({ logoOpacity })}
          />
        </>
      )}
    </>
  );
}

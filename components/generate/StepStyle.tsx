import { useState } from "react";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import PosterImage from "@/components/ui/PosterImage";
import Switch from "@/components/ui/Switch";
import Title from "@/components/ui/Title";
import { events } from "@/data/events";
import { products } from "@/data/products";
import { themes } from "@/data/themes";
import type { StepProps } from "@/hooks/usePosterForm";

const other = "Other";

export default function StepStyle({ choices, change }: StepProps) {
  const names = products.find((p) => p.name === choices.product)?.themes ?? [];
  const productThemes = names.flatMap((name) =>
    themes.filter((t) => t.name === name),
  );

  const isKnown = events.some((e) => e.name === choices.event);
  /** Kept apart, so typing "Eid" doesn't pick that button. */
  const [typing, setTyping] = useState(!isKnown);

  return (
    <>
      <Title
        title="Choose the style"
        text={
          productThemes.length > 0
            ? "Pick a theme if there is one, then the style."
            : "Pick a theme if there is one, then describe the scene."
        }
      />
      <div>
        <h3 className="mb-2 text-sm font-semibold">Theme</h3>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))]">
          {[...events, { name: other, icon: "pencil" as const }].map(({ name, icon }) => {
            const selected = typing ? name === other : name === choices.event;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  if (selected) return;
                  setTyping(name === other);
                  change({ event: name === other ? "" : name });
                }}
                className={`flex h-11 items-center gap-2.5 rounded-xl border-[1.5px] px-3 text-left text-[0.8125rem] font-medium transition active:scale-[0.97] lg:h-[4.75rem] lg:flex-col lg:justify-center lg:gap-2 lg:px-1 lg:text-center ${
                  selected
                    ? "border-accent bg-tint text-accent-dark"
                    : "border-transparent bg-page hover:bg-tab"
                }`}
              >
                <Icon name={icon} className="size-5" />
                {name}
              </button>
            );
          })}
        </div>
        {typing && (
          <Input
            label="Your theme"
            placeholder="ex: Grand opening"
            maxLength={60}
            autoFocus
            value={choices.event}
            onValue={(event) => change({ event })}
            className="mt-3 animate-rise"
          />
        )}
      </div>
      {productThemes.length > 0 && (
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Style</h3>
          <Switch
            label="Style"
            options={["Preset", "Custom"] as const}
            value={choices.themeMode}
            onChange={(themeMode) => change({ themeMode })}
          />
        </div>
      )}
      {choices.themeMode === "Preset" ? (
        <div className="grid grid-cols-3 gap-3 lg:gap-x-[1.125rem]">
          {productThemes.map(({ name, image }) => {
            const selected = choices.theme === name;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => change({ theme: name })}
                className={`text-left text-[0.8125rem] font-semibold lg:text-sm ${
                  selected ? "text-accent-dark" : ""
                }`}
              >
                <PosterImage
                  src={image}
                  className={`mb-1.5 h-[5.25rem] rounded-[0.875rem] ${
                    selected ? "ring-2 ring-accent ring-offset-2" : ""
                  }`}
                />
                {name}
              </button>
            );
          })}
        </div>
      ) : (
        <Input
          label="Describe the scene"
          placeholder="ex: Wooden table, soft morning light, a cup of tea behind the plate"
          rows={3}
          value={choices.scene}
          onValue={(scene) => change({ scene })}
        />
      )}
    </>
  );
}

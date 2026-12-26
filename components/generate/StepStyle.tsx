import Chip from "@/components/ui/Chip";
import Input from "@/components/ui/Input";
import PosterImage from "@/components/ui/PosterImage";
import Switch from "@/components/ui/Switch";
import Title from "@/components/ui/Title";
import { events } from "@/data/events";
import { extras } from "@/data/options";
import { products } from "@/data/products";
import { themes } from "@/data/themes";
import type { StepProps } from "@/hooks/usePosterForm";

export default function StepStyle({ choices, change }: StepProps) {
  const names = products.find((p) => p.name === choices.product)?.themes ?? [];
  const productThemes = names.flatMap((name) =>
    themes.filter((t) => t.name === name),
  );

  return (
    <>
      <Title
        title="Choose the style"
        text={
          productThemes.length > 0
            ? "Pick an event if there is one, then the theme."
            : "Pick an event if there is one, then describe the scene."
        }
      />
      <div>
        <h3 className="mb-2 text-sm font-semibold">Event</h3>
        <div className="scroll-row flex gap-2 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 lg:flex-wrap">
          {events.map(({ name }) => (
            <Chip
              key={name}
              selected={choices.event === name}
              onClick={() => change({ event: name })}
            >
              {name}
            </Chip>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Theme</h3>
        {productThemes.length > 0 && (
          <Switch
            label="Theme"
            options={["Preset", "Custom"] as const}
            value={choices.themeMode}
            onChange={(themeMode) => change({ themeMode })}
          />
        )}
      </div>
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
        <>
          <Input
            label="Describe the scene"
            placeholder="ex: Wooden table, soft morning light, a cup of tea behind the plate"
            rows={3}
            value={choices.scene}
            onValue={(scene) => change({ scene })}
          />
          <div className="flex flex-col gap-3 lg:flex-row lg:gap-6">
            {Object.entries(extras).map(([title, names]) => (
              <div key={title} className="flex-1">
                <h3 className="mb-2 text-sm font-semibold">{title}</h3>
                <div className="flex flex-wrap gap-2">
                  {names.map((name) => {
                    const selected = choices.extras.includes(name);
                    return (
                      <Chip
                        key={name}
                        selected={selected}
                        onClick={() =>
                          change({
                            extras: selected
                              ? choices.extras.filter((x) => x !== name)
                              : [...choices.extras, name],
                          })
                        }
                      >
                        {name}
                      </Chip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

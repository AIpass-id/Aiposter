import Chip from "@/components/ui/Chip";
import Switch from "@/components/ui/Switch";
import Title from "@/components/ui/Title";
import { findSize, sizes } from "@/data/sizes";
import type { StepProps } from "@/hooks/usePosterForm";

export default function StepFinish({
  choices,
  change,
  goTo,
  premium,
}: StepProps & { goTo: (step: number) => void; premium: boolean }) {
  const theme = choices.themeMode === "Preset" ? choices.theme : "Custom";
  const names = choices.products.map((p) => p.name.trim()).filter(Boolean);
  const sells = choices.product === "Other" ? choices.otherProduct : choices.product;
  const type = [sells, choices.type].map((x) => x.trim()).filter(Boolean);
  const size = findSize(choices.size);
  const rows = [
    {
      name: choices.products.length > 1 ? "Products" : "Product",
      value: names.join(", ") || "None",
      step: 0,
    },
    { name: "Type", value: type.join(", ") || "None", step: 1 },
    { name: "Event", value: choices.event, step: 2 },
    { name: "Style", value: theme, step: 2 },
    { name: "Headline", value: choices.headline || "None", step: 0 },
    {
      name: "Logo",
      value: choices.showLogo && choices.logo ? choices.logoPosition : "None",
      step: 3,
    },
  ];

  return (
    <>
      <Title
        title="Ready to generate"
        text="Check your choices, then make the poster."
      />
      <dl>
        {rows.map((row) => (
          <div
            key={row.name}
            className="flex min-h-[3.25rem] items-center gap-2 border-b border-line py-2 text-[0.9375rem] lg:min-h-[2.8rem] lg:text-sm"
          >
            <dt className="w-[4.75rem] shrink-0 text-sm text-soft lg:w-[9rem]">
              {row.name}
            </dt>
            <dd className="min-w-0 flex-1 font-semibold break-words">{row.value}</dd>
            <button
              type="button"
              aria-label={`Edit ${row.name.toLowerCase()}`}
              onClick={() => goTo(row.step)}
              className="text-sm font-semibold text-accent-dark underline"
            >
              Edit
            </button>
          </div>
        ))}
      </dl>
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">Poster size</h3>
          <span className="text-[0.8125rem] text-soft">
            {size.width} x {size.height} px
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {sizes.map(({ name, width, height }) => (
            <Chip
              key={name}
              selected={name === size.name}
              onClick={() => change({ size: name })}
            >
              <span className="flex items-center gap-2">
                {/* The shape of the poster, in a square so the names line up. */}
                <span
                  aria-hidden="true"
                  className="flex size-[1.125rem] shrink-0 items-center justify-center"
                >
                  <span
                    className="rounded-[2px] border-[1.5px] border-current"
                    style={{
                      width: `${(width / Math.max(width, height)) * 100}%`,
                      height: `${(height / Math.max(width, height)) * 100}%`,
                    }}
                  />
                </span>
                {name}
              </span>
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">How many posters?</h3>
        {premium ? (
          <Switch
            label="How many posters?"
            options={["1 poster", "4 variations"] as const}
            value={choices.count === 1 ? "1 poster" : "4 variations"}
            onChange={(value) => change({ count: value === "1 poster" ? 1 : 4 })}
          />
        ) : (
          <p className="text-sm text-soft">
            1 poster with a free account. Premium has 4 variations and no limit.
          </p>
        )}
      </div>
    </>
  );
}

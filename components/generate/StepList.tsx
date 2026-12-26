import Icon from "@/components/ui/Icon";
import { steps } from "@/data/steps";

/** Side list on desktop, one row on top on mobile. */
export default function StepList({
  step,
  furthest,
  goTo,
}: {
  step: number;
  furthest: number;
  goTo: (step: number) => void;
}) {
  return (
    <nav
      aria-label="Steps"
      className="border-line max-lg:border-b max-lg:px-2 max-lg:pt-4 max-lg:pb-3 lg:border-r lg:py-12 lg:pr-6 lg:pl-7"
    >
      <h2 className="mb-6 pl-4 text-[1.485rem] leading-tight font-bold max-lg:hidden">
        Steps
      </h2>
      <ol className="flex lg:flex-col lg:gap-1.5">
        {steps.map((name, i) => {
          const active = i === step;
          const done = !active && i < furthest;
          return (
            <li key={name} className="flex-1">
              <button
                type="button"
                disabled={i > furthest}
                aria-current={active ? "step" : undefined}
                onClick={() => goTo(i)}
                className={`flex w-full items-center gap-1.5 text-xs font-medium transition-colors max-lg:flex-col lg:h-[3.25rem] lg:gap-3.5 lg:rounded-xl lg:px-4 lg:text-sm ${
                  active
                    ? "font-semibold text-accent-dark lg:bg-tint"
                    : done
                      ? "text-ink"
                      : "text-soft"
                }`}
              >
                <span
                  className={`flex size-[1.375rem] shrink-0 items-center justify-center rounded-full transition-colors ${
                    active
                      ? "bg-accent"
                      : done
                        ? "bg-ink text-white"
                        : "border-2 border-[#a5abaf]"
                  }`}
                >
                  {done && <Icon name="check" className="size-3.5" />}
                </span>
                {name}
                {name === "Logo" && (
                  <span className="ml-auto text-xs max-lg:hidden">Optional</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

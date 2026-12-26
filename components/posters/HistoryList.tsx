import SavedImage from "@/components/ui/SavedImage";
import { formatTime } from "@/lib/format";
import { posterKey } from "@/lib/images";
import type { Version } from "@/types";

/** Version list, shared by Result and PosterDetail. */
export default function HistoryList({
  versions,
  selected,
  onSelect,
}: {
  versions: Version[];
  selected?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="font-bold">History</h3>
        <span className="text-[0.8125rem] text-soft">
          {versions.length} {versions.length === 1 ? "version" : "versions"}
        </span>
      </div>
      <ul className="flex flex-col gap-2 lg:max-h-[12.6rem] lg:overflow-y-auto">
        {versions.map((version) => {
          const active = version.id === selected;
          return (
            <li key={version.id} className="animate-rise">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(version.id)}
                className={`flex w-full items-center gap-3 rounded-xl border-[1.5px] py-1.5 pr-3 pl-2 text-left transition-colors ${
                  active ? "border-accent bg-tint" : "border-transparent bg-page"
                }`}
              >
                <SavedImage
                  imageKey={posterKey(version.id, 0)}
                  className="h-[2.875rem] w-9 shrink-0 rounded-md"
                />
                <span className="min-w-0 flex-1 text-[0.8125rem]">
                  <span
                    className={`block text-sm font-semibold ${active ? "text-accent-dark" : ""}`}
                  >
                    {version.name}
                  </span>
                  <span className="block truncate">{version.note}</span>
                </span>
                <span className="shrink-0 text-xs text-soft">
                  {formatTime(version.createdAt, true)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

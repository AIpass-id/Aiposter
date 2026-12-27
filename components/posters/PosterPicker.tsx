import Icon from "@/components/ui/Icon";
import SavedImage from "@/components/ui/SavedImage";
import { useRefresh } from "@/hooks/useRefresh";
import { posterKey } from "@/lib/images";
import type { Version } from "@/types";

/** The big poster, with the other ones beside it when there are more. */
export default function PosterPicker({
  version,
  picked,
  onPick,
}: {
  version: Version;
  picked: number;
  onPick: (index: number) => void;
}) {
  const many = version.imageCount > 1;
  const { refresh, busy, message } = useRefresh(version.id, picked);
  return (
    <div>
      <div className="flex h-[19.5rem] gap-3.5 lg:h-[17.75rem]">
        <div className="relative flex flex-1">
          <SavedImage
            imageKey={posterKey(version.id, picked)}
            label={many ? `Poster ${picked + 1}` : "Your poster"}
            empty={version.size}
            className="flex-1 rounded-xl [&_img]:object-contain"
          />
          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            aria-label="Refresh this poster"
            title="Refresh this poster"
            className="absolute top-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-white text-accent-dark shadow transition-colors hover:bg-tint"
          >
            <Icon name="refresh" className={`size-[1.125rem] ${busy ? "animate-spin" : ""}`} />
          </button>
        </div>
        {many && (
          <div className="flex w-[4.5rem] flex-col gap-3 lg:w-[3.95rem]">
            {Array.from({ length: version.imageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === picked}
                onClick={() => onPick(i)}
                className={`flex min-h-0 flex-1 rounded-lg transition-shadow ${
                  i === picked ? "ring-2 ring-accent ring-offset-2" : ""
                }`}
              >
                <SavedImage
                  imageKey={posterKey(version.id, i)}
                  label={`Poster ${i + 1}`}
                  className="w-full rounded-lg"
                />
              </button>
            ))}
          </div>
        )}
      </div>
      {message && (
        <p role="alert" className="mt-2 text-sm text-accent-dark">
          {message}
        </p>
      )}
    </div>
  );
}

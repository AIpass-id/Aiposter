import HistoryList from "@/components/posters/HistoryList";
import PosterPicker from "@/components/posters/PosterPicker";
import BottomBar from "@/components/ui/BottomBar";
import Button from "@/components/ui/Button";
import DownloadButton from "@/components/ui/DownloadButton";
import { posterKey } from "@/lib/images";
import type { Version } from "@/types";
import EditBar from "./EditBar";

export default function Result({
  versions,
  version,
  picked,
  busy,
  premium,
  editMessage,
  onEdit,
  onPick,
  onPickVersion,
  onAgain,
  onBack,
  className = "",
}: {
  versions: Version[];
  version?: Version;
  picked: number;
  busy: boolean;
  premium: boolean;
  editMessage: string;
  onEdit: (wish: string) => Promise<boolean>;
  onPick: (index: number) => void;
  onPickVersion: (id: string) => void;
  onAgain: () => void;
  onBack: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Result"
      className={`flex flex-1 flex-col border-line lg:border-l lg:px-6 lg:py-9 ${className}`}
    >
      <div className="flex flex-col gap-3.5 max-lg:px-4 max-lg:pt-[1.125rem] max-lg:pb-4 lg:gap-4 lg:pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[1.375rem] leading-tight font-bold lg:text-[1.485rem]">
            Result
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onAgain}
            className="text-sm font-semibold text-accent-dark underline lg:hidden"
          >
            {busy ? "Generating..." : "Generate again"}
          </button>
        </div>
        {version && (
          <>
            <PosterPicker version={version} picked={picked} onPick={onPick} />
            <EditBar
              premium={premium}
              busy={busy}
              message={editMessage}
              onEdit={onEdit}
            />
            <HistoryList
              versions={versions}
              selected={version.id}
              onSelect={onPickVersion}
            />
          </>
        )}
      </div>
      {version && (
        <BottomBar>
          <Button variant="outline" onClick={onBack} className="w-[7.5rem] lg:hidden">
            Back
          </Button>
          <DownloadButton imageKey={posterKey(version.id, picked)} />
        </BottomBar>
      )}
    </section>
  );
}

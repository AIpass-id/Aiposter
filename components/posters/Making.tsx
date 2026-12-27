"use client";

import { useEffect, useState } from "react";
import PosterImage from "@/components/ui/PosterImage";
import Spinner from "@/components/ui/Spinner";
import { useMaking } from "@/hooks/useMaking";
import { describeDraft, newDraft, stepNames } from "@/lib/progress";

/** Minutes and seconds since the start, such as 1:05. */
function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  return (
    <span className="text-sm text-soft tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

const ring = (active: boolean) => (active ? "ring-2 ring-accent ring-offset-2" : "");

/** The real work of the AI, step by step, while the posters are made. */
export default function Making() {
  const { drafts, startedAt } = useMaking();
  const [selected, setSelected] = useState(0);
  /** An older version to look at. null follows the newest. */
  const [older, setOlder] = useState<number | null>(null);
  const draft = drafts[selected] ?? newDraft;
  const { step, code, versions } = draft;
  const [title, text] = describeDraft(draft);
  const shown = older ?? versions.length - 1;
  const image = versions[shown]?.image ?? null;

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <Spinner className="size-5 shrink-0 border-[3px]" />
        <h2 className="flex-1 text-[1.375rem] leading-tight font-bold lg:text-[1.485rem]">
          {drafts.length > 1 ? "Making your posters" : "Making your poster"}
        </h2>
        <Clock key={startedAt} since={startedAt} />
      </div>

      {drafts.length > 1 && (
        <div className="grid grid-cols-4 gap-3">
          {drafts.map((one, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === selected}
              onClick={() => {
                setSelected(i);
                setOlder(null);
              }}
              className="text-left"
            >
              <PosterImage
                src={one.versions.at(-1)?.image ?? null}
                label={`Poster ${i + 1}`}
                empty="..."
                className={`h-16 w-full rounded-lg transition-shadow ${ring(i === selected)}`}
              />
              <span className="mt-1.5 block text-xs font-semibold">Poster {i + 1}</span>
              <span className="block truncate text-xs text-soft">{stepNames[one.step]}</span>
            </button>
          ))}
        </div>
      )}

      {image ? (
        <PosterImage
          src={image}
          label={`Version ${shown + 1}`}
          className="h-[19.5rem] rounded-xl lg:h-[17.75rem] [&_img]:object-contain"
        />
      ) : (
        <div className="flex h-[19.5rem] items-center justify-center rounded-xl bg-page lg:h-[17.75rem]">
          <Spinner className="size-12 border-4" />
        </div>
      )}

      <div role="status">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-soft">{text}</p>
      </div>

      {versions.length > 0 && (
        <div className="flex gap-3 overflow-x-auto p-1">
          {versions.map((version, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === shown}
              onClick={() => setOlder(i === versions.length - 1 ? null : i)}
              className="shrink-0 animate-rise text-center text-xs text-soft"
            >
              <PosterImage
                src={version.image}
                label={`Version ${i + 1}`}
                className={`h-[3.75rem] w-12 rounded-md transition-shadow ${ring(i === shown)}`}
              />
              <span className="mt-1.5 block">{i + 1}</span>
            </button>
          ))}
        </div>
      )}

      {code && step !== "ready" && step !== "failed" && (
        // What the AI writes. The newest line is at the bottom.
        <div
          aria-hidden="true"
          className="flex h-24 animate-rise flex-col justify-end overflow-hidden rounded-xl bg-ink px-3.5 py-2.5"
        >
          <pre className="font-mono text-[0.6875rem] leading-relaxed break-all whitespace-pre-wrap text-white/75">
            {code}
          </pre>
        </div>
      )}

      <p className="mt-auto text-xs text-soft">
        This can take a few minutes. Keep this tab open: the poster downloads to
        your device when it is ready.
      </p>
    </div>
  );
}

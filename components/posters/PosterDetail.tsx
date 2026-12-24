"use client";

import Link from "next/link";
import { useState } from "react";
import BottomBar from "@/components/ui/BottomBar";
import { buttonClass } from "@/components/ui/Button";
import DownloadButton from "@/components/ui/DownloadButton";
import { posterKey } from "@/lib/images";
import type { Poster } from "@/types";
import HistoryList from "./HistoryList";
import PosterPicker from "./PosterPicker";

/** One poster with its history, edit and download. */
export default function PosterDetail({ poster }: { poster: Poster }) {
  const [versionId, setVersionId] = useState(poster.versions[0].id);
  const [picked, setPicked] = useState(0);
  const version =
    poster.versions.find((v) => v.id === versionId) ?? poster.versions[0];

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-3.5 max-lg:px-4 max-lg:pt-5 max-lg:pb-4 lg:pb-3.5">
        <div>
          <h2 className="text-[1.375rem] leading-tight font-bold lg:text-[1.485rem]">
            {poster.name}
          </h2>
          <p className="mt-1 text-sm text-soft">
            {poster.type}, {poster.event}, {poster.theme}
          </p>
        </div>
        <PosterPicker version={version} picked={picked} onPick={setPicked} />
        <HistoryList
          versions={poster.versions}
          selected={version.id}
          onSelect={(id) => {
            setVersionId(id);
            setPicked(0);
          }}
        />
      </div>
      <BottomBar>
        <Link href={`/?poster=${poster.id}`} className={buttonClass("outline", "w-[7.5rem] lg:w-24")}>
          Edit
        </Link>
        <DownloadButton imageKey={posterKey(version.id, picked)} />
      </BottomBar>
    </div>
  );
}

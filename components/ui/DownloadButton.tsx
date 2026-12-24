"use client";

import { useImage } from "@/hooks/useImage";
import Button, { buttonClass } from "./Button";

/** Downloads the selected picture. Off when this browser doesn't have it. */
export default function DownloadButton({ imageKey }: { imageKey: string }) {
  const src = useImage(imageKey);
  const label = "Download selected image";
  if (!src) {
    return (
      <Button disabled className="flex-1" title="There is no picture to download yet">
        {label}
      </Button>
    );
  }
  return (
    <a href={src} download="ai-poster" className={buttonClass("main", "flex-1")}>
      {label}
    </a>
  );
}

"use client";

import { useImage } from "@/hooks/useImage";
import PosterImage from "./PosterImage";

/** PosterImage for a picture that is saved in this browser. */
export default function SavedImage({
  imageKey,
  ...props
}: {
  imageKey: string;
  label?: string;
  empty?: string;
  className?: string;
}) {
  return <PosterImage src={useImage(imageKey)} {...props} />;
}

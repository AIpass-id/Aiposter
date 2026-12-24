"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/** Opens the poster in the address: /?poster=... Shows nothing itself. */
export default function OpenPoster({ open }: { open: (id: string) => void }) {
  const id = useSearchParams().get("poster");
  // The page stays alive when hidden, so don't undo later changes.
  const opened = useRef<string | null>(null);

  useEffect(() => {
    if (!id || opened.current === id) return;
    opened.current = id;
    open(id);
  }, [id, open]);

  return null;
}

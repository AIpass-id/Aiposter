"use client";

import { useId, useRef } from "react";
import Button from "./Button";

export default function FileButton({
  accept,
  onFile,
  children,
}: {
  accept: string;
  onFile: (file: File) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();

  return (
    <>
      <input
        ref={ref}
        id={id}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <Button variant="grey" onClick={() => ref.current?.click()}>
        {children}
      </Button>
    </>
  );
}

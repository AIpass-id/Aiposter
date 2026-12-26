"use client";

import { useId, useRef } from "react";
import Button from "./Button";

export default function FileButton({
  accept,
  multiple = false,
  onFiles,
  children,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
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
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length > 0) onFiles(files);
          e.target.value = "";
        }}
      />
      <Button variant="grey" onClick={() => ref.current?.click()}>
        {children}
      </Button>
    </>
  );
}

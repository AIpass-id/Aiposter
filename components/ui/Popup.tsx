"use client";

import { useEffect, useRef } from "react";

/** Center on desktop, bottom sheet on mobile. Esc and a click outside close it. */
export default function Popup({
  title,
  text,
  onClose,
  children,
}: {
  title: string;
  text: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[29.7rem] animate-sheet backdrop:animate-fade lg:animate-pop rounded-2xl bg-white text-ink shadow-2xl backdrop:bg-ink/45 max-lg:mb-0 max-lg:w-full max-lg:max-w-none max-lg:rounded-b-none max-lg:rounded-t-[1.25rem]"
    >
      <div className="flex flex-col gap-3 px-4 pt-2.5 pb-6 lg:p-6">
        <span className="mx-auto h-1 w-9 rounded-full bg-field lg:hidden" />
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-soft">{text}</p>
        {children}
      </div>
    </dialog>
  );
}

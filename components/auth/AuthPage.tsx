import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "@/components/ui/Icon";

/** The full page around the login and register forms, mostly for phones. */
export default function AuthPage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-accent">
      <span className="absolute top-[84px] left-1/2 size-[330px] -translate-x-1/2 rounded-full bg-accent-dark" />
      <header className="relative grid h-[179px] grid-cols-[2.75rem_1fr_2.75rem] content-start items-center px-3 pt-2 text-white">
        <Link
          href="/"
          aria-label="Back"
          className="flex size-11 items-center justify-center"
        >
          <Icon name="back" />
        </Link>
        <p className="text-center text-2xl font-bold">AI Poster</p>
      </header>
      <main className="relative flex flex-1 flex-col justify-center rounded-t-[1.75rem] bg-white px-5 pt-6 pb-[7.75rem]">
        <div className="mx-auto w-full max-w-md animate-rise">
          <h1 className="text-center text-[2.5rem] leading-tight font-bold">
            {title}
          </h1>
          <p className="mt-1 mb-[1.125rem] text-center text-sm text-soft">
            {text}
          </p>
          {children}
        </div>
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/help", label: "Help", icon: "help" },
];

/** Dropdown on desktop, side bar on mobile. */
export default function Menu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="tap flex size-9 items-center text-white lg:size-11 lg:justify-center"
      >
        <Icon name="menu" className="-ml-1.5 size-[2.125rem] lg:ml-0 lg:size-[2.625rem]" />
      </button>
      {open && (
        <>
          <div
            onClick={close}
            className="fixed inset-0 z-20 animate-fade bg-ink/45 lg:bg-transparent"
          />
          <nav
            aria-label="Menu"
            className="fixed inset-y-0 left-0 z-30 w-[290px] animate-slide lg:origin-top-left lg:animate-pop overflow-hidden rounded-r-[1.25rem] bg-white shadow-2xl lg:absolute lg:inset-y-auto lg:top-full lg:mt-2 lg:w-56 lg:rounded-xl"
          >
            <div className="relative h-[132px] overflow-hidden bg-accent text-white lg:hidden">
              <span className="absolute top-10 left-[110px] size-[220px] rounded-full bg-accent-dark" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={close}
                className="absolute top-2 right-2 flex size-11 items-center justify-center"
              >
                <Icon name="close" />
              </button>
              <span className="absolute bottom-5 left-5 text-2xl font-bold">
                AI Poster
              </span>
            </div>
            <ul className="p-3 pt-4 lg:p-2">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex items-center gap-3.5 rounded-xl p-2 font-medium hover:bg-page lg:gap-3 lg:py-1.5 lg:text-sm"
                  >
                    <span className="flex size-10 items-center justify-center rounded-[0.625rem] bg-tint text-accent-dark lg:size-8">
                      <Icon name={item.icon} className="size-5" />
                    </span>
                    <span className="flex-1">{item.label}</span>
                    <Icon name="right" className="size-5 text-soft lg:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}

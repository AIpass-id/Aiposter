"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/ui/Icon";

const tabs: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Generate", icon: "sparkle" },
  { href: "/note", label: "Note", icon: "note" },
  { href: "/posters", label: "My posters", icon: "picture" },
];

/** Three equal parts on mobile, folder tabs on desktop. */
export default function Tabs() {
  const path = usePathname();
  const onePoster = path.startsWith("/posters/");
  const active = tabs.findIndex((tab) =>
    tab.href === "/" ? path === "/" : path.startsWith(tab.href),
  );

  return (
    <nav
      aria-label="Pages"
      className={`relative flex max-lg:h-[3.125rem] max-lg:pt-1 lg:mt-5 lg:h-12 lg:items-end lg:gap-1.5 lg:px-7 ${
        onePoster ? "max-lg:hidden" : ""
      }`}
    >
      {/* Goes a bit under the white card, to fill its round corners. */}
      <span className="absolute inset-x-0 top-1 -bottom-4 -z-10 rounded-t-[0.875rem] bg-tab-shade/50 lg:hidden" />
      {tabs.map((tab, i) => {
        const on = i === active;
        const divider = i > 0 && !on && i - 1 !== active;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={on ? "page" : undefined}
            className={`relative flex items-center justify-center gap-1.5 text-base font-semibold whitespace-nowrap transition-colors max-lg:flex-1 max-[22.5rem]:text-sm lg:rounded-t-xl lg:text-lg ${
              on
                ? "tab-curve rounded-t-[0.875rem] bg-white lg:h-12 lg:px-5"
                : "text-white lg:h-[2.625rem] lg:bg-tab-dark lg:px-4 lg:hover:bg-accent-dark"
            }`}
          >
            {divider && (
              <span className="absolute left-0 h-[1.125rem] w-px bg-white/45 lg:hidden" />
            )}
            <Icon
              name={tab.icon}
              className={`size-4 lg:hidden ${on ? "text-accent" : ""}`}
            />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

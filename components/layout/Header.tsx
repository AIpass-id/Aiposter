"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";
import AccountDropdown from "./AccountDropdown";
import Menu from "./Menu";

export default function Header() {
  // One poster's page has a back arrow instead of the menu on mobile.
  const onePoster = usePathname().startsWith("/posters/");

  return (
    <header className="grid grid-cols-[auto_1fr_auto] items-center px-4 py-6 lg:px-0 lg:pt-4 lg:pb-0">
      {onePoster && (
        <Link
          href="/posters"
          aria-label="Back to My posters"
          className="tap flex size-9 items-center text-white lg:hidden"
        >
          <Icon name="back" className="-ml-1.5 size-5" />
        </Link>
      )}
      <div className={onePoster ? "max-lg:hidden" : ""}>
        <Menu />
      </div>
      <h1 className="text-center text-2xl font-bold text-white lg:col-span-3 lg:row-start-2 lg:mt-1 lg:text-[3.06rem] lg:leading-tight lg:tracking-tight">
        <Link href="/">AI Poster</Link>
      </h1>
      <div className="lg:col-start-3 lg:row-start-1">
        <AccountDropdown />
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import Chip from "@/components/ui/Chip";
import SavedImage from "@/components/ui/SavedImage";
import Spinner from "@/components/ui/Spinner";
import Title from "@/components/ui/Title";
import { dateGroup, formatTime } from "@/lib/format";
import { posterKey } from "@/lib/images";
import type { Poster } from "@/types";

/** All posters, grouped by date, with a product filter. */
export default function PosterGrid({
  posters,
  making,
  selected,
}: {
  posters: Poster[];
  /** A new poster is being made now. */
  making: boolean;
  /** Desktop only: the poster shown on the right. */
  selected?: string;
}) {
  const [filter, setFilter] = useState("All");
  const filters = ["All", ...new Set(posters.map((p) => p.product))];
  const shown = posters.filter((p) => filter === "All" || p.product === filter);
  const groups = [...new Set(shown.map((p) => dateGroup(p.updatedAt)))];

  return (
    <div className="flex flex-col gap-4">
      <Title title="My posters" text="All the posters you have made." />
      {posters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((name) => (
            <Chip key={name} selected={filter === name} onClick={() => setFilter(name)}>
              {name}
            </Chip>
          ))}
        </div>
      )}
      {making && (
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-4">
          <Link href="/posters" scroll={false} className="animate-rise">
            <span className="flex h-[12.25rem] items-center justify-center rounded-xl bg-page lg:h-[7.75rem]">
              <Spinner className="size-9 border-[3px]" />
            </span>
            <span className="mt-1.5 block text-sm font-semibold">New poster</span>
            <span className="block text-xs text-soft">
              Being made<span className="lg:hidden">. Keep this tab open.</span>
            </span>
          </Link>
        </div>
      )}
      {groups.map((group) => (
        <section key={group}>
          <h3 className="mb-2.5 text-[0.9375rem] font-semibold lg:text-sm">
            {group}
          </h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown
              .filter((p) => dateGroup(p.updatedAt) === group)
              .map((poster) => {
                const active = poster.id === selected;
                return (
                  <li key={poster.id} className="animate-rise">
                    <Link
                      href={`/posters/${poster.id}`}
                      scroll={false}
                      className="block"
                    >
                      <SavedImage
                        imageKey={posterKey(poster.versions[0].id, 0)}
                        label="Poster"
                        empty={poster.versions[0].size}
                        className={`h-[12.25rem] rounded-xl lg:h-[7.75rem] ${
                          active ? "ring-accent ring-offset-2 lg:ring-2" : ""
                        }`}
                      />
                      <span
                        className={`mt-1.5 block text-sm font-semibold ${
                          active ? "lg:text-accent-dark" : ""
                        }`}
                      >
                        {poster.name}
                      </span>
                      <span className="block text-xs text-soft">{poster.event}, {formatTime(poster.updatedAt, true).split(",")[0]}</span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

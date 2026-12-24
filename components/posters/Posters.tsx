"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Board from "@/components/layout/Board";
import { buttonClass } from "@/components/ui/Button";
import Title from "@/components/ui/Title";
import { useAccount } from "@/hooks/useAccount";
import { api, messageOf } from "@/lib/api";
import type { Poster } from "@/types";
import PosterDetail from "./PosterDetail";
import PosterGrid from "./PosterGrid";

function Empty({ text, href, link }: { text: string; href?: string; link?: string }) {
  return (
    <Board className="items-start max-lg:rounded-tr-none gap-4 px-4 py-5 lg:p-9">
      <Title title="My posters" text={text} />
      {href && (
        <Link href={href} className={buttonClass("main")}>
          {link}
        </Link>
      )}
    </Board>
  );
}

/**
 * Desktop shows the list and one poster together.
 * Mobile shows the list, or one poster when there is an id.
 */
export default function Posters({ id }: { id?: string }) {
  const account = useAccount();
  const email = account?.email;
  // Kept with the email, so another account never sees them.
  const [loaded, setLoaded] = useState<{ email: string; posters: Poster[] }>();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!email) return;
    let current = true;
    api<{ posters: Poster[] }>("posters")
      .then((data) => {
        if (!current) return;
        setLoaded({ email, posters: data.posters });
        setError("");
      })
      .catch((problem) => {
        if (current) setError(messageOf(problem));
      });
    return () => {
      current = false;
    };
  }, [email]);

  const posters = loaded?.email === email ? loaded?.posters : undefined;

  if (account === null) {
    return <Empty text="Log in to keep and see your posters." href="/login" link="Log in" />;
  }
  if (error) return <Empty text={error} />;
  if (!posters) return <Empty text="Loading your posters..." />;
  if (posters.length === 0) {
    return <Empty text="You have no posters yet." href="/" link="Make a poster" />;
  }
  const poster = id ? posters.find((p) => p.id === id) : posters[0];
  if (!poster) {
    return <Empty text="This poster wasn't found." href="/posters" link="See all posters" />;
  }

  return (
    <Board className={`lg:grid lg:grid-cols-[minmax(0,1fr)_28.1rem] ${id ? "" : "max-lg:rounded-tr-none"}`}>
      <div
        className={`max-lg:px-4 max-lg:py-5 lg:p-9 ${id ? "max-lg:hidden" : ""}`}
      >
        <PosterGrid posters={posters} selected={poster.id} />
      </div>
      <div
        className={`flex flex-1 flex-col border-line lg:border-l lg:p-9 ${
          id ? "" : "max-lg:hidden"
        }`}
      >
        <PosterDetail key={poster.id} poster={poster} />
      </div>
    </Board>
  );
}

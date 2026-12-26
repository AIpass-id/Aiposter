"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Board from "@/components/layout/Board";
import { buttonClass } from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import Title from "@/components/ui/Title";
import { useAccount } from "@/hooks/useAccount";
import { useMaking } from "@/hooks/useMaking";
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

function Making() {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
    >
      <Spinner className="size-14 border-4" />
      <div>
        <p className="text-lg font-bold">Making your poster</p>
        <p className="mt-1 text-sm text-soft">
          This can take a few minutes. Keep this tab open.
        </p>
      </div>
    </div>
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
  const [loaded, setLoaded] = useState<{
    email: string;
    posters: Poster[];
    finished: number;
  }>();
  const { busy, finished, problem } = useMaking();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!email) return;
    let current = true;
    api<{ posters: Poster[] }>("posters")
      .then((data) => {
        if (!current) return;
        setLoaded({ email, posters: data.posters, finished });
        setError("");
      })
      .catch((reason) => {
        if (current) setError(messageOf(reason));
      });
    return () => {
      current = false;
    };
  }, [email, finished]);

  const posters = loaded?.email === email ? loaded?.posters : undefined;

  if (account === null) {
    return <Empty text="Log in to keep and see your posters." href="/login" link="Log in" />;
  }
  if (error) return <Empty text={error} />;
  if (!posters) return <Empty text="Loading your posters..." />;
  // Until the new poster is in the list too.
  const making = busy || loaded?.finished !== finished;
  if (posters.length === 0 && !making && !problem) {
    return <Empty text="You have no posters yet." href="/" link="Make a poster" />;
  }
  const poster = id ? posters.find((p) => p.id === id) : posters[0];
  if (id && !poster) {
    return <Empty text="This poster wasn't found." href="/posters" link="See all posters" />;
  }

  return (
    <Board className={`lg:grid lg:grid-cols-[minmax(0,1fr)_28.1rem] ${id ? "" : "max-lg:rounded-tr-none"}`}>
      <div
        className={`max-lg:px-4 max-lg:py-5 lg:p-9 ${id ? "max-lg:hidden" : ""}`}
      >
        {problem && !making && (
          <p role="alert" className="mb-4 rounded-xl bg-tint px-4 py-3 text-sm text-accent-dark">
            {problem}{" "}
            <Link href="/" className="font-semibold underline">
              Back to Generate
            </Link>
          </p>
        )}
        <PosterGrid
          posters={posters}
          making={making}
          selected={making && !id ? undefined : poster?.id}
        />
      </div>
      <div
        className={`flex flex-1 flex-col border-line lg:border-l lg:p-9 ${
          id ? "" : "max-lg:hidden"
        }`}
      >
        {making && !id ? (
          <Making />
        ) : (
          poster && <PosterDetail key={poster.id} poster={poster} />
        )}
      </div>
    </Board>
  );
}

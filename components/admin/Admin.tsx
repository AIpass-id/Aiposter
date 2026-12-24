"use client";

import { useCallback, useEffect, useState } from "react";
import Board from "@/components/layout/Board";
import Title from "@/components/ui/Title";
import { useAccount } from "@/hooks/useAccount";
import { api, messageOf } from "@/lib/api";
import type { AdminOverview } from "@/types";
import KeyList from "./KeyList";
import UserList from "./UserList";

/** The page only hides things. The real check is in supabase/admin.sql. */
export default function Admin() {
  const account = useAccount();
  const admin = account?.admin === true;
  const [data, setData] = useState<AdminOverview>();
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api<AdminOverview>("admin").then(
        (overview) => {
          setData(overview);
          setError("");
        },
        (problem) => setError(messageOf(problem)),
      ),
    [],
  );

  useEffect(() => {
    if (admin) void load();
  }, [admin, load]);

  if (!admin || !data) {
    const text =
      account === undefined || (admin && !error)
        ? "Loading..."
        : error || "Only the admin can open this page.";
    return (
      <Board className="px-4 py-5 lg:p-9">
        <Title title="Admin" text={text} />
      </Board>
    );
  }

  return (
    <Board className="max-lg:gap-8 max-lg:px-4 max-lg:py-5 lg:grid lg:grid-cols-2">
      <div className="min-w-0 lg:p-9">
        <UserList users={data.users} />
      </div>
      <div className="min-w-0 border-line lg:border-l lg:p-9">
        <KeyList keys={data.keys} reload={load} />
      </div>
    </Board>
  );
}

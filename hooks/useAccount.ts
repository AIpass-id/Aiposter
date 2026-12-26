import { useEffect, useSyncExternalStore } from "react";
import { api, postJson } from "@/lib/api";
import type { Account } from "@/types";

/** undefined = still loading, null = logged out. Shared by all components. */
let account: Account | null | undefined;
let started = false;
const listeners = new Set<() => void>();

function set(value: Account | null) {
  account = value;
  listeners.forEach((listener) => listener());
}

async function refresh() {
  set((await api<{ account: Account | null }>("account")).account);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function logIn(email: string, password: string) {
  await postJson("login", { email, password });
  await refresh();
}

/** Returns true when the user must open the link in the email first. */
export async function register(name: string, email: string, password: string) {
  const { confirm } = await postJson<{ confirm: boolean }>("register", {
    name,
    email,
    password,
  });
  if (!confirm) await refresh();
  return confirm;
}

export async function logOut() {
  await postJson("logout", {});
  set(null);
}

export async function activateKey(key: string) {
  await postJson("premium", { key });
  await refresh();
}

export function useAccount() {
  useEffect(() => {
    if (started) return;
    started = true;
    refresh().catch(() => set(null));
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => account,
    () => undefined,
  );
}

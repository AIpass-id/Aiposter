"use client";

import Link from "next/link";
import { useState } from "react";
import LoginForm from "@/components/auth/LoginForm";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import { activateKey, logOut, useAccount } from "@/hooks/useAccount";
import { messageOf } from "@/lib/api";
import { formatTime } from "@/lib/format";
import type { Account } from "@/types";

const trigger =
  "tap flex size-9 items-center justify-center rounded-full border-[1.6px] border-white text-white lg:size-11 lg:border-2";

const day = (time: string | null) => (time ? formatTime(time).split(",")[0] : "");

function PremiumKey({ account }: { account: Account | null }) {
  const expired = account?.plan === "expired";
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!account) return setMessage("Log in first, then enter your key.");
    setBusy(true);
    setMessage("");
    try {
      await activateKey(key);
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details open={expired} className="group">
      <summary className="flex list-none items-center gap-2 px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <span className="flex-1">Premium key</span>
        {expired && (
          <span className="rounded-full bg-tint px-2 py-0.5 text-xs text-accent-dark">
            Expired
          </span>
        )}
        <Icon
          name="down"
          className="size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <form
        className="flex animate-rise flex-col gap-2 px-3 pb-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {expired && (
          <p className="text-[0.8125rem] text-soft">
            Your premium ended on {day(account.endsAt)}. Enter a new key to continue.
          </p>
        )}
        <Input
          label="Enter your key"
          quiet
          placeholder="POST-XXXXX-XXXXX"
          value={key}
          onValue={setKey}
          required
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Checking..." : "Activate"}
        </Button>
        <p role="status" className="text-[0.8125rem] text-accent-dark empty:hidden">
          {message}
        </p>
      </form>
    </details>
  );
}

export default function AccountDropdown() {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [register, setRegister] = useState(false);

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      {/* Logged out on mobile: the login has its own page. */}
      {!account && (
        <Link href="/login" aria-label="Login" className={`${trigger} lg:hidden`}>
          <Icon name="user" className="size-5 lg:size-6" />
        </Link>
      )}
      <button
        type="button"
        aria-label="Account"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`${trigger} ${account ? "" : "max-lg:hidden"}`}
      >
        <Icon name="user" className="size-5 lg:size-6" />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} className="fixed inset-0 z-20" />
          <div
            className={`absolute top-full right-0 z-30 mt-2 w-60 origin-top-right animate-pop rounded-xl bg-white py-1.5 shadow-2xl lg:w-56 ${
              account ? "" : "max-lg:hidden"
            }`}
          >
            {account ? (
              <>
                <p className="flex items-center gap-2 px-3 py-2 text-sm text-soft">
                  <span className="min-w-0 flex-1">
                    {account.name && (
                      <span className="block truncate font-semibold text-ink">
                        {account.name}
                      </span>
                    )}
                    <span className="block truncate">{account.email}</span>
                  </span>
                  {account.plan === "free" && (
                    <span className="rounded-full bg-page px-2 py-0.5 text-xs">
                      Free
                    </span>
                  )}
                </p>
                {account.plan === "premium" ? (
                  <p className="mx-1.5 rounded-md bg-tint px-1.5 py-2 text-sm font-semibold text-accent-dark">
                    Premium
                    <span className="block text-xs font-normal">
                      Until {day(account.endsAt)}
                    </span>
                  </p>
                ) : (
                  <PremiumKey key={account.plan} account={account} />
                )}
                {account.admin && (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 text-sm font-semibold hover:bg-page"
                  >
                    Admin panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    logOut().catch(() => {});
                  }}
                  className="w-full px-3 py-2 text-left text-sm font-medium text-soft hover:text-ink"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <div className="border-b border-line px-3 pt-1.5 pb-2">
                  <p className="text-lg leading-tight font-bold">
                    {register ? "Create account" : "Login"}
                  </p>
                  <p className="mt-0.5 text-[0.8125rem] text-soft">
                    {register
                      ? "Register for free"
                      : "Log in to use our services"}
                  </p>
                </div>
                <div className="px-3 pt-2 pb-3">
                  <LoginForm
                    compact
                    register={register}
                    onSwitch={() => setRegister(!register)}
                  />
                </div>
                <div className="border-t border-line pt-1">
                  <PremiumKey account={null} />
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

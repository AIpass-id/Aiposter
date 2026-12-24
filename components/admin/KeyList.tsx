"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Popup from "@/components/ui/Popup";
import Switch from "@/components/ui/Switch";
import Title from "@/components/ui/Title";
import { api, messageOf, postJson } from "@/lib/api";
import { formatTime } from "@/lib/format";
import type { PremiumKey } from "@/types";

const small = "tap text-sm font-semibold text-accent-dark underline";

export default function KeyList({
  keys,
  reload,
}: {
  keys: PremiumKey[];
  reload: () => Promise<void>;
}) {
  const [amount, setAmount] = useState("1");
  const [days, setDays] = useState("30");
  const [show, setShow] = useState<"Unused" | "Used">("Unused");
  const [copied, setCopied] = useState("");
  const [deleting, setDeleting] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const shown = keys.filter((k) => (k.usedAt !== null) === (show === "Used"));

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      await reload();
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  async function copy(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(key);
    } catch {
      setMessage("The key couldn't be copied. Select it and copy it yourself.");
    }
  }

  return (
    <section aria-label="Premium keys" className="flex flex-col gap-4">
      <Title title="Premium keys" text="Each key works once, for one user." />
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setShow("Unused");
          void run(() =>
            postJson("admin", { amount: Number(amount), days: Number(days) }),
          );
        }}
      >
        <Input
          label="How many"
          type="number"
          min={1}
          max={20}
          required
          value={amount}
          onValue={setAmount}
          className="min-w-0 flex-1"
        />
        <Input
          label="Days"
          type="number"
          min={1}
          max={365}
          required
          value={days}
          onValue={setDays}
          className="min-w-0 flex-1"
        />
        <Button type="submit" disabled={busy} className="max-lg:h-12">
          Make keys
        </Button>
      </form>
      <p role="status" className="text-sm text-accent-dark empty:hidden">
        {message}
      </p>
      <div>
        <Switch
          label="Which keys"
          options={["Unused", "Used"] as const}
          value={show}
          onChange={setShow}
        />
      </div>
      {shown.length === 0 && (
        <p className="text-sm text-soft">No {show.toLowerCase()} keys.</p>
      )}
      <ul>
        {shown.map((item) => (
          <li
            key={item.key}
            className="flex items-center gap-4 border-b border-line py-2.5 text-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.key}</p>
              <p className="truncate text-[0.8125rem] text-soft">
                {item.days} days
                {item.usedAt &&
                  `, used by ${item.usedBy ?? "a deleted user"} on ${formatTime(item.usedAt)}`}
              </p>
            </div>
            {!item.usedAt && (
              <>
                <button
                  type="button"
                  aria-label={`Copy ${item.key}`}
                  onClick={() => void copy(item.key)}
                  className={small}
                >
                  {copied === item.key ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.key}`}
                  disabled={busy}
                  onClick={() => setDeleting(item.key)}
                  className={small}
                >
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {deleting && (
        <Popup
          title="Delete this key?"
          text={`${deleting} will stop working. You can't undo this.`}
          onClose={() => setDeleting("")}
        >
          <div className="flex gap-2">
            <Button variant="grey" onClick={() => setDeleting("")} className="flex-1">
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setDeleting("");
                void run(() =>
                  api("admin", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ key: deleting }),
                  }),
                );
              }}
            >
              Delete key
            </Button>
          </div>
        </Popup>
      )}
    </section>
  );
}

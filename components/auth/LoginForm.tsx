"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import { logIn } from "@/hooks/useAccount";
import { messageOf } from "@/lib/api";

/** compact = the small version inside the account dropdown. */
export default function LoginForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const iconSize = compact ? "size-4" : "size-5";

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      await logIn(email, password);
      setPassword("");
      if (!compact) router.push("/");
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={`flex flex-col ${compact ? "gap-3" : "gap-[1.125rem]"}`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Input
        label="Email"
        quiet={compact}
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onValue={setEmail}
        icon={<Icon name="mail" className={iconSize} />}
      />
      <Input
        label="Password"
        quiet={compact}
        type={show ? "text" : "password"}
        name="password"
        autoComplete="current-password"
        required
        value={password}
        onValue={setPassword}
        icon={<Icon name="lock" className={iconSize} />}
        end={
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="tap text-soft hover:text-ink"
          >
            <Icon name={show ? "eyeOff" : "eye"} className={iconSize} />
          </button>
        }
      />
      <Button type="submit" disabled={busy} className={compact ? "mt-1 lg:h-10!" : "h-[3.375rem]! rounded-[0.875rem]! lg:h-12!"}>
        {busy ? "Logging in..." : "Log in"}
      </Button>
      <p role="status" className="text-center text-sm text-accent-dark empty:hidden">
        {message}
      </p>
    </form>
  );
}

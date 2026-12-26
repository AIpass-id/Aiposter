"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import { logIn, register as makeAccount } from "@/hooks/useAccount";
import { messageOf } from "@/lib/api";

const switchStyle = "tap font-semibold text-accent-dark hover:underline";

type Props = {
  /** The small version inside the account dropdown. */
  compact?: boolean;
  /** Makes a new account instead of logging in. */
  register?: boolean;
  /** Changes between login and register. Without it, the link opens the other page. */
  onSwitch?: () => void;
};

export default function LoginForm({
  compact = false,
  register = false,
  onSwitch,
}: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const iconSize = compact ? "size-4" : "size-5";

  async function submit() {
    if (register && password !== repeated) {
      setMessage("The two passwords are not the same.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const confirm = register && (await makeAccount(name, email, password));
      if (!register) await logIn(email, password);
      setPassword("");
      setRepeated("");
      if (confirm) setSent(true);
      else if (!compact) router.push("/");
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  const other = register ? "Log in" : "Register";
  const switchLink = onSwitch ? (
    <button
      type="button"
      onClick={() => {
        setMessage("");
        setSent(false);
        onSwitch();
      }}
      className={switchStyle}
    >
      {other}
    </button>
  ) : (
    <Link href={register ? "/login" : "/register"} className={switchStyle}>
      {other}
    </Link>
  );

  if (sent) {
    return (
      <div role="status" className="text-center text-sm">
        <p className="font-semibold">Check your email</p>
        <p className="mt-1 mb-3 break-words text-soft">
          Open the link we sent to {email}, then log in. No email? Look in your
          spam folder, or log in if you already have an account.
        </p>
        {switchLink}
      </div>
    );
  }

  return (
    <form
      className={`flex flex-col ${compact ? "gap-3" : "gap-[1.125rem]"}`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {register && (
        <Input
          label="Name"
          className="animate-rise"
          quiet={compact}
          name="name"
          autoComplete="name"
          placeholder="ex: Budi Santoso"
          maxLength={60}
          required
          value={name}
          onValue={setName}
          icon={<Icon name="user" className={iconSize} />}
        />
      )}
      <Input
        label="Email"
        quiet={compact}
        type="email"
        name="email"
        autoComplete="email"
        placeholder={register ? "ex: budi@gmail.com" : undefined}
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
        autoComplete={register ? "new-password" : "current-password"}
        minLength={register ? 8 : undefined}
        placeholder={register ? "8+ characters" : undefined}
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
      {register && (
        <Input
          label="Confirm password"
          className="animate-rise"
          quiet={compact}
          type={show ? "text" : "password"}
          name="confirm-password"
          autoComplete="new-password"
          placeholder="Same password again"
          required
          value={repeated}
          onValue={setRepeated}
          icon={<Icon name="lock" className={iconSize} />}
        />
      )}
      <Button type="submit" disabled={busy} className={compact ? "mt-1 lg:h-10!" : "h-[3.375rem]! rounded-[0.875rem]! lg:h-12!"}>
        {busy ? "Please wait..." : register ? "Create account" : "Log in"}
      </Button>
      <p role="status" className="text-center text-sm text-accent-dark empty:hidden">
        {message}
      </p>
      <p className="text-center text-sm text-soft">
        {register ? "Already have an account?" : "New here?"} {switchLink}
      </p>
    </form>
  );
}

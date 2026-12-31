"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { brokenLink, MIN_PASSWORD, usesPassword, useSession } from "@/lib/session";
import { Picture } from "./picture";
import { Button, ErrorNote, Field, inputStyles } from "./ui";

type View = "login" | "signup" | "forgot" | "dev";

const words: Record<View, { title: string; intro: string | null; submit: string }> = {
  login: { title: "Every trip,\nin one place", intro: null, submit: "Log in" },
  signup: { title: "Create your account", intro: "Your trips are private to you.", submit: "Create account" },
  forgot: { title: "Reset your password", intro: "We’ll email you a link to choose a new one.", submit: "Send link" },
  dev: { title: "Every trip,\nin one place", intro: null, submit: "Continue" },
};

/** Runs a form's action once at a time, and keeps its error. */
function useSubmit(action: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, onSubmit };
}

export function Login() {
  const session = useSession();
  const [view, setView] = useState<View>(usesPassword ? "login" : "dev");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const form = useSubmit(async () => {
    setNotice(null);
    if (view === "dev") return session.signInForDev(name);
    if (view === "login") return session.logIn(email, password);
    if (view === "forgot") {
      await session.sendReset(email);
      setNotice(`If ${email} has an account, a reset link is on its way.`);
      return;
    }
    if (await session.signUp(name.trim(), email, password)) {
      go("login");
      setNotice(`Open the link we sent to ${email}, then log in. Already have an account? Just log in.`);
    }
  });

  function go(next: View) {
    setView(next);
    setPassword("");
    setNotice(null);
    form.setError(null);
  }

  return (
    <Screen {...words[view]} onSubmit={form.onSubmit}>
      <ErrorNote error={form.error ?? (brokenLink && view === "login" && !notice ? "That email link has expired or was already used. Log in, or ask for a new link." : null)} />
      {notice && (
        <p role="status" className="rounded-2xl bg-soft p-4 text-[15px]">
          {notice}
        </p>
      )}
      {(view === "signup" || view === "dev") && (
        <Field label="Your name" hint={view === "dev" ? "Test login, for development only." : undefined}>
          <input required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
        </Field>
      )}
      {view !== "dev" && (
        <Field label="Email">
          <input required type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} className={inputStyles} />
        </Field>
      )}
      {(view === "login" || view === "signup") && <PasswordField isNew={view === "signup"} value={password} onChange={setPassword} />}
      <Button type="submit" disabled={form.busy}>
        {form.busy ? "One moment…" : words[view].submit}
      </Button>
      {view === "login" && (
        <div className="flex justify-between">
          <TextButton onClick={() => go("signup")}>Create account</TextButton>
          <TextButton onClick={() => go("forgot")}>Forgot password?</TextButton>
        </div>
      )}
      {(view === "signup" || view === "forgot") && <TextButton onClick={() => go("login")}>Back to log in</TextButton>}
    </Screen>
  );
}

/** Shown after opening the link in a password reset email. */
export function NewPassword() {
  const session = useSession();
  const [password, setPassword] = useState("");
  const form = useSubmit(() => session.setPassword(password));
  return (
    <Screen title="Choose a new password" intro="You’ll use it the next time you log in." onSubmit={form.onSubmit}>
      <ErrorNote error={form.error} />
      <PasswordField isNew value={password} onChange={setPassword} />
      <Button type="submit" disabled={form.busy}>
        {form.busy ? "Saving…" : "Save password"}
      </Button>
      <TextButton onClick={() => void session.signOut()}>Cancel</TextButton>
    </Screen>
  );
}

const arches = [
  { art: "goa", look: "h-[65%] object-[22%_50%]" },
  { art: "jaipur", look: "h-[84%] object-center" },
  { art: "munnar", look: "h-[74%] object-[72%_50%]" },
  { art: "ladakh", look: "h-[58%] object-center" },
];

function Screen({ title, intro, onSubmit, children }: { title: string; intro: string | null; onSubmit: (event: FormEvent) => void; children: ReactNode }) {
  return (
    <form onSubmit={onSubmit} className="flex min-h-dvh flex-col">
      <div aria-hidden="true" className="flex h-[min(42dvh,356px)] shrink-0 items-end gap-2.5 bg-brand px-4 pt-[env(safe-area-inset-top)]">
        {arches.map(({ art, look }) => (
          <Picture key={art} photo={null} art={`/art/${art}.svg`} className={`w-0 min-w-0 flex-1 rounded-t-full ${look}`} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-3.5 px-6 pt-6 pb-8">
        <p className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="" className="size-9 rounded-[10px]" />
          <span className="display text-xl">Tripmate</span>
        </p>
        <h1 className="display text-[33px] leading-[1.05] whitespace-pre-line">{title}</h1>
        {intro && <p className="text-muted">{intro}</p>}
        <div className="flex flex-col gap-3.5 pt-1">{children}</div>
      </div>
    </form>
  );
}

function PasswordField({ isNew, value, onChange }: { isNew: boolean; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={isNew ? "New password" : "Password"} hint={isNew ? `At least ${MIN_PASSWORD} characters.` : undefined}>
      <input
        required
        type="password"
        minLength={isNew ? MIN_PASSWORD : undefined}
        maxLength={72}
        autoComplete={isNew ? "new-password" : "current-password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputStyles}
      />
    </Field>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="min-h-11 cursor-pointer text-[15px] font-bold text-brand hover:text-brand-dark">
      {children}
    </button>
  );
}

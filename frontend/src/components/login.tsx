"use client";

import { usePathname } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { goaBeach } from "@/lib/general-photos";
import { brokenLink, MIN_PASSWORD, usesPassword, useSession } from "@/lib/session";
import { Picture } from "./picture";
import { Button, ErrorNote, Field, Icon, icons, inputStyles, Wordmark } from "./ui";
import { Website } from "./website";

type View = "login" | "signup" | "forgot" | "dev";

const words: Record<View, { title: string; intro: string | null; submit: string }> = {
  login: { title: "Welcome back", intro: null, submit: "Log in" },
  signup: { title: "Create account", intro: "Your trips are private to you.", submit: "Create account" },
  forgot: { title: "Forgot your password?", intro: "We’ll email you a link to choose a new one.", submit: "Send link" },
  dev: { title: "Welcome back", intro: null, submit: "Log in" },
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

  // Someone who opened a trip's address, or a link from an email, came to log in.
  const [opened, setOpened] = useState(usePathname() !== "/" || brokenLink);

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
  function open(next: View) {
    go(usesPassword ? next : "dev");
    setOpened(true);
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <Screen {...words[view]} onSubmit={form.onSubmit} className={opened ? "" : "lg:hidden"} onLeave={() => setOpened(false)}>
        <ErrorNote error={form.error ?? (brokenLink && view === "login" && !notice ? "That email link has expired or was already used. Log in, or ask for a new link." : null)} />
        {notice && (
          <p role="status" className="rounded-2xl bg-mint p-4 text-[15px]">
            {notice}
          </p>
        )}
        {(view === "signup" || view === "dev") && (
          <Field label="Your name" icon={icons.person}>
            <input required maxLength={80} autoComplete="name" placeholder="Name your friends know" value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
          </Field>
        )}
        {view !== "dev" && (
          <Field label="Email" icon={icons.mail}>
            <input required type="email" autoComplete="email" autoCapitalize="none" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputStyles} />
          </Field>
        )}
        {(view === "login" || view === "signup") && <PasswordField key={view} isNew={view === "signup"} value={password} onValue={setPassword} />}
        {view === "dev" && <p className="px-1 text-[13px] text-muted">Test login, for development only.</p>}
        <Button type="submit" disabled={form.busy} className="mt-1">
          {form.busy ? "One moment…" : words[view].submit}
        </Button>
        {view === "login" && (
          <>
            <button type="button" onClick={() => go("forgot")} className="min-h-11 cursor-pointer self-center rounded-lg px-2 text-[15px] font-medium underline underline-offset-3 hover:text-teal-ink">
              Forgot password?
            </button>
            <hr className="border-line" />
            <Button look="soft" onClick={() => go("signup")}>
              Create account
            </Button>
          </>
        )}
        {(view === "signup" || view === "forgot") && (
          <Button look="text" onClick={() => go("login")}>
            Back to log in
          </Button>
        )}
      </Screen>
      {!opened && <Website open={open} />}
    </>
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
      <PasswordField isNew value={password} onValue={setPassword} />
      <Button type="submit" disabled={form.busy}>
        {form.busy ? "Saving…" : "Save password"}
      </Button>
      <Button look="text" onClick={() => void session.signOut()}>
        Cancel
      </Button>
    </Screen>
  );
}

/** A photo with the form on a sheet over it. On computers the sheet is a card in the middle. */
function Screen({ title, intro, onSubmit, onLeave, className = "", children }: { title: string; intro: string | null; onSubmit: (event: FormEvent) => void; onLeave?: () => void; className?: string; children: ReactNode }) {
  return (
    <div data-wide className={`relative isolate flex min-h-dvh flex-col lg:items-center lg:justify-center lg:py-12 ${className}`}>
      <div className="absolute inset-x-0 top-0 -z-10 h-[46dvh] min-h-72 lg:fixed lg:inset-0 lg:h-auto">
        <Picture photo={goaBeach} art="/art/goa.svg" wide first focus="78% 50%" className="size-full" />
        <div className="scrim absolute inset-0" />
      </div>
      <p className="pt-[calc(env(safe-area-inset-top)+1.5rem)] text-center text-white lg:hidden">
        <Wordmark className="text-2xl" />
      </p>
      <form onSubmit={onSubmit} className="appear mx-auto mt-[calc(38dvh-5rem)] flex w-full max-w-xl flex-1 flex-col gap-3.5 rounded-t-[28px] bg-ground px-5.5 pt-8 pb-8 lg:m-0 lg:max-w-md lg:flex-none lg:rounded-[28px] lg:p-9 lg:shadow-lift">
        {onLeave && (
          <button type="button" aria-label="Back to the website" onClick={onLeave} className="mb-2 flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-lg max-lg:hidden">
            <Icon path={icons.back} size={18} weight={2} />
            <Wordmark />
          </button>
        )}
        <div className="mb-1.5">
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
          {intro && <p className="mt-1 text-[15px] text-muted">{intro}</p>}
        </div>
        {children}
      </form>
    </div>
  );
}

function PasswordField({ isNew = false, value, onValue }: { isNew?: boolean; value: string; onValue: (value: string) => void }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Field label={isNew ? "New password" : "Password"} icon={icons.lock} hint={isNew ? `At least ${MIN_PASSWORD} characters.` : undefined}>
        <input
          required
          type={shown ? "text" : "password"}
          minLength={isNew ? MIN_PASSWORD : undefined}
          maxLength={72}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={isNew ? "Choose a password" : "Your password"}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          className={`${inputStyles} pr-10`}
        />
      </Field>
      <button type="button" aria-label="Show password" aria-pressed={shown} onClick={() => setShown(!shown)} className={`absolute top-3 right-2 flex size-11 cursor-pointer items-center justify-center rounded-full ${shown ? "text-teal-ink" : "text-muted"}`}>
        <Icon path={icons.eye} />
      </button>
    </div>
  );
}

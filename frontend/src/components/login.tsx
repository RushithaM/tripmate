"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { brokenLink, MIN_PASSWORD, usesPassword, useSession } from "@/lib/session";
import { welcomePhoto } from "@/lib/general-photos";
import { PhotoCredits, Picture } from "./picture";
import { Button, ErrorNote, Field, inputStyles } from "./ui";

type View = "login" | "signup" | "forgot" | "dev";

const everyTrip = (
  <>
    Every trip,
    <br />
    in <em>one place</em>
  </>
);
const words: Record<View, { title: ReactNode; intro: string | null; submit: string }> = {
  login: { title: everyTrip, intro: null, submit: "Log in" },
  signup: {
    title: (
      <>
        Bring your
        <br />
        <em>friends</em> along
      </>
    ),
    intro: "Your trips are private to you.",
    submit: "Create account",
  },
  forgot: {
    title: (
      <>
        Forgot your
        <br />
        <em>password</em>?
      </>
    ),
    intro: "We’ll email you a link to choose a new one.",
    submit: "Send link",
  },
  dev: { title: everyTrip, intro: null, submit: "Continue" },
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
        <p role="status" className="rounded-3xl bg-cream p-4 text-[15px]">
          {notice}
        </p>
      )}
      {(view === "signup" || view === "dev") && (
        <Field label="Your name" hint={view === "dev" ? "Test login, for development only." : undefined}>
          <input required maxLength={80} autoComplete="name" placeholder="Name your friends know" value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
        </Field>
      )}
      {view !== "dev" && (
        <Field label="Email">
          <input required type="email" autoComplete="email" autoCapitalize="none" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputStyles} />
        </Field>
      )}
      {(view === "login" || view === "signup") && <PasswordField isNew={view === "signup"} value={password} onChange={setPassword} />}
      <Button look="dark" type="submit" disabled={form.busy}>
        {form.busy ? "One moment…" : words[view].submit}
      </Button>
      {view === "login" && (
        <div className="grid grid-cols-2 gap-2.5">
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
    <Screen
      title={
        <>
          Choose a new
          <br />
          <em>password</em>
        </>
      }
      intro="You’ll use it the next time you log in." onSubmit={form.onSubmit}>
      <ErrorNote error={form.error} />
      <PasswordField isNew value={password} onChange={setPassword} />
      <Button look="dark" type="submit" disabled={form.busy}>
        {form.busy ? "Saving…" : "Save password"}
      </Button>
      <TextButton onClick={() => void session.signOut()}>Cancel</TextButton>
    </Screen>
  );
}

function Screen({ title, intro, onSubmit, children }: { title: ReactNode; intro: string | null; onSubmit: (event: FormEvent) => void; children: ReactNode }) {
  return (
    <form onSubmit={onSubmit} className="flex min-h-dvh flex-col">
      <header className="relative h-[min(48dvh,400px)] shrink-0 overflow-hidden rounded-bl-[150px] text-white">
        <Picture photo={welcomePhoto} art="/art/goa.svg" first className="size-full" />
        <div className="scrim absolute inset-0" />
        <p className="absolute top-[calc(env(safe-area-inset-top)+2rem)] left-6 text-[17px] font-semibold tracking-[0.14em] text-night">TRIPMATE</p>
        <h1 className="absolute right-6 bottom-8 left-21 text-right text-4xl leading-[1.18] font-medium tracking-[-0.02em] [&_em]:text-glow">{title}</h1>
      </header>
      <div className="flex flex-1 flex-col gap-4 px-6 pt-7 pb-6">
        {intro && <p className="text-[15px] text-muted">{intro}</p>}
        {children}
        <div className="mt-auto">
          <PhotoCredits items={[{ name: "Sunset", photo: welcomePhoto }]} />
        </div>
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

const TextButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <Button look="text" className="px-1!" onClick={onClick}>
    {children}
  </Button>
);

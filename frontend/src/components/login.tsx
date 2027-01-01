"use client";

import { usePathname } from "next/navigation";
import { type ComponentProps, type FormEvent, type PointerEvent, type ReactNode, useId, useState } from "react";
import { brokenLink, MIN_PASSWORD, usesPassword, useSession } from "@/lib/session";
import { welcomePlaces } from "@/lib/general-photos";
import { Picture } from "./picture";
import { Button, ErrorNote, Icon, icons } from "./ui";
import { Website, WebsiteLinks } from "./website";

type View = "login" | "signup" | "forgot" | "dev";

const whereNext = (
  <>
    Where to <em>next</em>?
  </>
);
const words: Record<View, { title: ReactNode; intro: string | null; submit: string }> = {
  login: {
    // The website on computers has already asked "Where to next?".
    title: (
      <>
        <span className="lg:hidden">{whereNext}</span>
        <span className="max-lg:hidden">
          Welcome <em>back</em>
        </span>
      </>
    ),
    intro: null,
    submit: "Log in",
  },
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
  dev: { title: whereNext, intro: null, submit: "Continue" },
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
    <Screen {...words[view]} onSubmit={form.onSubmit} website={{ opened, open, close: () => setOpened(false) }}>
      <ErrorNote error={form.error ?? (brokenLink && view === "login" && !notice ? "That email link has expired or was already used. Log in, or ask for a new link." : null)} />
      {notice && (
        <p role="status" className="rounded-3xl bg-cream p-4 text-[15px]">
          {notice}
        </p>
      )}
      <Rows>
        {(view === "signup" || view === "dev") && <Row label="Your name" required maxLength={80} autoComplete="name" placeholder="Name your friends know" value={name} onValue={setName} />}
        {view !== "dev" && <Row label="Email" required type="email" autoComplete="email" autoCapitalize="none" placeholder="you@example.com" value={email} onValue={setEmail} />}
        {(view === "login" || view === "signup") && <PasswordRow key={view} isNew={view === "signup"} value={password} onValue={setPassword} />}
      </Rows>
      {view === "signup" && passwordHint}
      {view === "dev" && <Hint>Test login, for development only.</Hint>}
      <Button look="dark" type="submit" disabled={form.busy}>
        {form.busy ? "One moment…" : words[view].submit}
        {!form.busy && <Icon path={icons.arrow} size={18} weight={2} />}
      </Button>
      {view === "login" && (
        <div className="flex flex-wrap justify-between gap-x-2.5">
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
      <Rows>
        <PasswordRow isNew value={password} onValue={setPassword} />
      </Rows>
      {passwordHint}
      <Button look="dark" type="submit" disabled={form.busy}>
        {form.busy ? "Saving…" : "Save password"}
      </Button>
      <TextButton onClick={() => void session.signOut()}>Cancel</TextButton>
    </Screen>
  );
}

type WebsiteProps = { opened: boolean; open: (view: "login" | "signup") => void; close: () => void };

/**
 * Phones show the photos above the form. Computers get the whole website: an introduction between the
 * photos, which the form replaces once it is opened, and below it what the app does.
 */
function Screen({ title, intro, onSubmit, children, website }: { title: ReactNode; intro: string | null; onSubmit: (event: FormEvent) => void; children: ReactNode; website?: WebsiteProps }) {
  const introduced = website && !website.opened;
  return (
    <div data-wide>
      <div
        onPointerMove={followPointer}
        className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-6 pt-[calc(env(safe-area-inset-top)+2rem)] pb-4 lg:grid lg:min-h-[clamp(660px,100dvh,1000px)] lg:max-w-[1600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,420px)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[92px_1fr] lg:gap-x-5 lg:gap-y-0 lg:overflow-clip lg:px-12 lg:py-0"
      >
        <header className="flex items-center justify-center lg:col-span-full lg:justify-between">
          <p className="text-[17px] font-semibold tracking-[0.14em] lg:text-xl">TRIPMATE</p>
          {website && <WebsiteLinks open={website.open} />}
        </header>
        <div className="flex max-h-94 min-h-44 flex-1 gap-2.5 lg:contents">
          {welcomePlaces.map(({ name, art, focus, photo }, i) => (
            <figure key={name} className={`rise relative min-w-0 flex-1 overflow-hidden rounded-t-full rounded-b-3xl lg:row-start-2 lg:mt-0 lg:self-end lg:rounded-b-none ${archStyles[i]}`}>
              <Picture photo={photo} art={art} first={i < 3} focus={focus} className="drift absolute inset-0 lg:-inset-x-[8%] lg:-inset-y-[4%]" />
              <span className="absolute inset-x-0 bottom-0 h-22 bg-linear-to-t from-[rgb(6_24_21/0.82)] to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-3.5 text-center text-[15px] font-semibold text-white lg:text-[17px]">{name}</figcaption>
            </figure>
          ))}
        </div>
        {introduced && (
          <div className="appear hidden flex-col items-center justify-center gap-6 pb-12 text-center lg:col-start-3 lg:row-start-2 lg:mx-3 lg:flex">
            <h1 className="text-[clamp(48px,5.4vw,80px)] leading-[1.04] font-medium tracking-[-0.025em] [&_em]:text-accent">
              Where to
              <br />
              <em>next</em>?
            </h1>
            <p className="text-lg leading-[1.55] text-muted">Plan every trip in one place, bring your friends with one link, and see who has paid.</p>
            <div className="flex flex-col items-center gap-1">
              <Button look="dark" className="px-7!" onClick={() => website.open("signup")}>
                Create account
                <Icon path={icons.arrow} size={18} weight={2} />
              </Button>
              <TextButton onClick={() => website.open("login")}>I already have an account</TextButton>
            </div>
          </div>
        )}
        <form onSubmit={onSubmit} className={`appear flex flex-col gap-4 lg:col-start-3 lg:row-start-2 lg:mx-3 lg:justify-center lg:pb-12 ${introduced ? "lg:hidden" : ""}`}>
          <h1 className="text-center text-4xl leading-[1.14] font-medium tracking-[-0.025em] lg:mb-3 lg:text-[clamp(38px,3.5vw,50px)] [&_em]:text-accent">{title}</h1>
          {intro && <p className="text-center text-[15px] text-muted">{intro}</p>}
          {children}
          {website && (
            <TextButton className="max-lg:hidden" onClick={website.close}>
              About Tripmate
            </TextButton>
          )}
        </form>
      </div>
      {website && <Website join={() => website.open("signup")} />}
    </div>
  );
}
const archStyles = [
  "mt-16 lg:col-start-1 lg:h-[72%] lg:[animation-delay:.21s]",
  "lg:col-start-2 lg:h-[92%] lg:[animation-delay:.1s]",
  "mt-16 lg:col-start-4 lg:h-[92%] lg:[animation-delay:.1s]",
  "hidden lg:col-start-5 lg:block lg:h-[72%] lg:[animation-delay:.21s]",
];

/** The photos drift a little with the mouse. */
function followPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--drift-x", String((event.clientX - box.left) / box.width - 0.5));
  event.currentTarget.style.setProperty("--drift-y", String((event.clientY - box.top) / box.height - 0.5));
}

/** The fields of a form, together in one white box. */
const Rows = ({ children }: { children: ReactNode }) => <div className="rounded-[26px] border border-edge bg-white">{children}</div>;

function Row({ label, onValue, children, className = "", ...props }: Omit<ComponentProps<"input">, "id" | "onChange"> & { label: string; onValue: (value: string) => void }) {
  const id = useId();
  return (
    <div className="relative rounded-[25px] px-4.5 pt-2.5 outline-label not-last:after:absolute not-last:after:inset-x-4.5 not-last:after:bottom-0 not-last:after:h-px not-last:after:bg-line has-[input:focus-visible]:outline-3">
      <label htmlFor={id} className="block text-[13px] font-semibold text-label">
        {label}
      </label>
      <input id={id} onChange={(e) => onValue(e.target.value)} className={`h-11 w-full min-w-0 appearance-none bg-transparent text-base outline-none! placeholder:text-muted ${className}`} {...props} />
      {children}
    </div>
  );
}

function PasswordRow({ isNew = false, value, onValue }: { isNew?: boolean; value: string; onValue: (value: string) => void }) {
  const [shown, setShown] = useState(false);
  return (
    <Row
      label={isNew ? "New password" : "Password"}
      required
      type={shown ? "text" : "password"}
      minLength={isNew ? MIN_PASSWORD : undefined}
      maxLength={72}
      autoComplete={isNew ? "new-password" : "current-password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      placeholder={isNew ? "Choose a password" : "Your password"}
      className="pr-10"
      value={value}
      onValue={onValue}
    >
      <button
        type="button"
        aria-label="Show password"
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
        className={`absolute right-2 bottom-1 flex size-11 cursor-pointer items-center justify-center rounded-full hover:text-ink ${shown ? "text-label" : "text-muted"}`}
      >
        <Icon path={icons.eye} size={21} />
      </button>
    </Row>
  );
}

const Hint = ({ children }: { children: ReactNode }) => <p className="-mt-2 px-4.5 text-[13px] text-muted">{children}</p>;
const passwordHint = <Hint>At least {MIN_PASSWORD} characters.</Hint>;

const TextButton = ({ onClick, className = "", children }: { onClick: () => void; className?: string; children: ReactNode }) => (
  <Button look="text" className={`px-1! ${className}`} onClick={onClick}>
    {children}
  </Button>
);

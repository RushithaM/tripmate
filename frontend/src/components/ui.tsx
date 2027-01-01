"use client";

import Link from "next/link";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

const base =
  "inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-center text-[15px] leading-tight font-semibold transition-colors disabled:opacity-60";
export const buttonStyles = {
  main: `${base} bg-gold text-ink hover:bg-gold-dark`,
  dark: `${base} bg-night text-white hover:bg-night-soft`,
  outline: `${base} border border-edge bg-white text-ink hover:bg-soft`,
  danger: `${base} border border-alert bg-white text-alert hover:bg-red-50`,
  text: `${base} text-label hover:text-ink`,
  dangerText: `${base} text-alert hover:text-ink`,
};
export type Look = keyof typeof buttonStyles;

export function Button({ look = "main", icon, className = "", type = "button", children, ...props }: ComponentProps<"button"> & { look?: Look; icon?: string }) {
  return (
    <button type={type} className={`${buttonStyles[look]} ${className}`} {...props}>
      {icon && <Icon path={icon} size={19} />}
      {children}
    </button>
  );
}

export function Icon({ path, size = 22, weight = 1.6 }: { path: string; size?: number; weight?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} className="shrink-0" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
export const icons = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M15 5l-7 7 7 7",
  bank: "M4 10l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16",
  beach: "M4 20h16M12 20V9M4.5 11a7.5 7.5 0 0 1 15 0z",
  bed: "M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  camera: "M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 10a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z",
  case: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  chat: "M4 5h16v11H10l-4.5 4V16H4z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  city: "M5 20V10h14v10M3.5 20h17M8 10a4 4 0 0 1 8 0M12 6V3.5M10 20v-4a2 2 0 0 1 4 0v4",
  clock: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  down: "M5 9l7 7 7-7",
  eye: "M2.5 12C5 7.5 8.2 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.7 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  food: "M7 3v7M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10v11M17 21v-7M17 14c-2 0-3-1.5-3-5s1.5-6 3-6z",
  forest: "M12 21v-6M12 3l5.5 7H15l4 5H5l4-5H6.5z",
  hills: "M2.5 19c3-7 6-7 8.5-2 2-6 6.5-7 10.5 2z",
  link: "M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1-1",
  list: "M4 6.5l1.5 1.5L8 5M4 12.5l1.5 1.5L8 11M4 18.5l1.5 1.5L8 17M11.5 6.5H20M11.5 12.5H20M11.5 18.5H20",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  logout: "M14 4h5v16h-5M4 12h11M11 8l4 4-4 4",
  map: "M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14",
  mountains: "M2.5 19L9 7l4 7 2.5-4 6 9z",
  next: "M9 5l7 7-7 7",
  pencil: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5",
  person: "M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5",
  pin: "M12 21c-4-5-6.5-8-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 13 16 16 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  plus: "M12 5v14M5 12h14",
  rupee: "M7 5h10M7 9.5h10M7 5c7 0 7 9 0 9l7 6",
  save: "M12 4v11M8 11l4 4 4-4M5 19h14",
  sure: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.5 12.2l2.5 2.5 4.7-5",
  train: "M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 11h14M8 21l2-4M16 21l-2-4",
  upload: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7",
};

/** The space around a screen. Screens with the bottom bar leave room for it. */
const space = "flex min-h-dvh flex-col gap-5.5 px-5 pt-[calc(env(safe-area-inset-top)+2rem)] lg:mx-auto lg:w-full lg:gap-7 lg:px-10 lg:pt-12 lg:pb-12";
/** A form or a short message, which stays narrow on computers. */
export const screenStyles = `${space} lg:max-w-2xl`;
/** A page that spreads out on computers. */
export const pageStyles = `${space} lg:max-w-6xl`;

/**
 * One column on phones: `top`, then the children, then `bottom`. On computers the children are on
 * the left, with `top` and `bottom` in a narrower column beside them.
 */
export function Columns({ top, bottom, children }: { top?: ReactNode; bottom?: ReactNode; children: ReactNode }) {
  const part = "flex min-w-0 flex-col gap-5.5 empty:hidden";
  return (
    <div className={`flex flex-col gap-5.5 lg:gap-x-7 xl:gap-x-10 ${bottom ? "lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] xl:grid-cols-[minmax(0,1fr)_22.5rem] lg:grid-rows-[auto_1fr]" : "lg:flex-row"}`}>
      {top && <div className={`${part} lg:order-last lg:col-start-2 lg:row-start-1 lg:w-74 lg:shrink-0 xl:w-90`}>{top}</div>}
      <div className={`${part} lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex-1`}>{children}</div>
      {bottom && <div className={`${part} lg:col-start-2 ${top ? "lg:row-start-2" : "lg:row-start-1"}`}>{bottom}</div>}
    </div>
  );
}

/** A dark half that asks for something and a light half to answer it: stacked on phones, side by side on computers. */
export function Split({ dark, children }: { dark: ReactNode; children: ReactNode }) {
  return (
    <div className="lg:px-10 lg:py-12">
      <div className="flex min-h-dvh flex-col bg-night lg:mx-auto lg:bg-white lg:min-h-140 lg:max-w-5xl lg:flex-row lg:overflow-hidden lg:rounded-[36px] lg:shadow-card">
        <div className="flex flex-col gap-5.5 px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-7.5 text-white lg:w-1/2 lg:bg-night lg:p-10">{dark}</div>
        <div className="flex flex-1 flex-col gap-4.5 rounded-t-[36px] bg-ground px-5 pt-7 pb-8 lg:rounded-none lg:bg-white lg:p-10">{children}</div>
      </div>
    </div>
  );
}

const round = "flex size-11.5 shrink-0 cursor-pointer items-center justify-center rounded-full";
export const roundStyles = {
  light: `${round} bg-white text-ink shadow-card hover:bg-soft`,
  dark: `${round} bg-night-soft text-white hover:bg-night-line`,
};

/** Goes to a page, or runs an action when the screen is only a view of the same page. */
export function Back({ to, label = "Back", look = "light" }: { to: string | (() => void); label?: string; look?: keyof typeof roundStyles }) {
  return typeof to === "string" ? (
    <Link href={to} aria-label={label} className={roundStyles[look]}>
      <Icon path={icons.back} size={20} />
    </Link>
  ) : (
    <button type="button" onClick={to} aria-label={label} className={roundStyles[look]}>
      <Icon path={icons.back} size={20} />
    </button>
  );
}

/** The small gold line above a headline. */
export function Label({ icon, dark = false, children }: { icon: string; dark?: boolean; children: ReactNode }) {
  return (
    <p className={`flex items-center gap-2 text-[13px] font-semibold tracking-wider uppercase ${dark ? "text-glow" : "text-label"}`}>
      <Icon path={icon} size={17} />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** A screen's title. Put the one word that matters in <em>. `action` shows only on computers, which have no bottom bar. */
export function Headline({
  label,
  icon,
  note,
  dark = false,
  big = false,
  action,
  children,
}: {
  label?: ReactNode;
  icon?: string;
  note?: ReactNode;
  dark?: boolean;
  big?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  const title = (
    <header className="flex min-w-0 flex-col gap-2">
      {label && icon && (
        <Label icon={icon} dark={dark}>
          {label}
        </Label>
      )}
      <h1
        className={`leading-[1.18] font-medium tracking-[-0.02em] text-balance break-words ${big ? "text-[34px] lg:text-[44px]" : "text-[32px] lg:text-[38px]"} ${dark ? "[&_em]:text-glow" : "[&_em]:text-accent"}`}
      >
        {children}
      </h1>
      {note && <p className={`text-[15px] leading-[1.4] break-words ${dark ? "text-night-muted" : "text-muted"}`}>{note}</p>}
    </header>
  );
  if (!action) return title;
  return (
    <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
      {title}
      <div className="flex shrink-0 gap-2.5 max-lg:hidden">{action}</div>
    </div>
  );
}

export const Heading = ({ children }: { children: ReactNode }) => <h2 className="min-w-0 text-[17px] leading-snug font-semibold break-words">{children}</h2>;

/** A small fact with its icon, such as the dates. */
export const Fact = ({ icon, children }: { icon: string; children: ReactNode }) => (
  <span className="flex items-center gap-1.5 text-sm text-muted">
    <Icon path={icon} size={17} />
    {children}
  </span>
);

/** Quiet reassurance about money, privacy or what happens next. */
export const Sure = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-2.5 text-sm leading-[1.45] text-muted">
    <span className="text-label">
      <Icon path={icons.sure} size={20} />
    </span>
    <span className="min-w-0 break-words">{children}</span>
  </p>
);

/** Something that needs the person, on a cream strip with a gold arrow. */
export function Strip({ icon, title, note, ...target }: { icon: string; title: string; note?: ReactNode } & ({ href: string } | { onClick: () => void })) {
  const styles = "flex w-full cursor-pointer items-center gap-3 rounded-3xl bg-cream py-3.5 pr-3.5 pl-4 text-left hover:bg-trail";
  const content = (
    <>
      <span className="text-label">
        <Icon path={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold break-words">{title}</span>
        {note && <span className="block text-[13px] break-words text-[#55594f]">{note}</span>}
      </span>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold">
        <Icon path={icons.arrow} size={20} />
      </span>
    </>
  );
  return "href" in target ? (
    <Link href={target.href} className={styles}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={target.onClick} className={styles}>
      {content}
    </button>
  );
}

export function Filters<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; icon?: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${option.value === value ? "border-gold bg-gold" : "border-line bg-white hover:bg-soft"}`}
        >
          {option.icon && <Icon path={option.icon} size={17} />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const Bar = ({ part, dark = false }: { part: number; dark?: boolean }) => (
  <span aria-hidden="true" className={`block h-2 overflow-hidden rounded-full ${dark ? "bg-night-line" : "bg-line"}`}>
    <span className="block h-full rounded-full bg-gold" style={{ width: `${part * 100}%` }} />
  </span>
);

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[13px] leading-[1.4] text-muted">{hint}</span>}
    </label>
  );
}
export const inputStyles = "h-13 w-full min-w-0 appearance-none rounded-[18px] border border-edge bg-white px-4 text-base placeholder:text-muted";

export function Select({ children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select {...props} className={`${inputStyles} pr-10`}>
        {children}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2">
        <Icon path={icons.down} size={18} />
      </span>
    </span>
  );
}

export function ErrorNote({ error, onRetry }: { error: Error | string | null | undefined; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-3xl bg-[#fbe6df] p-4 text-[15px] text-alert">
      {typeof error === "string" ? error : error.message}
      {onRetry && (
        <Button look="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** The free backend sleeps when unused, so say why the first load can be slow. */
export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="px-5 py-24 text-center text-muted">
      {slow ? "Waking up the server. This can take a minute." : "Loading…"}
    </p>
  );
}

export const initialOf = (name: string) => [...name][0]?.toUpperCase();
export const Initial = ({ name, plain = false }: { name: string; plain?: boolean }) => (
  <span aria-hidden="true" className={`flex size-11 shrink-0 items-center justify-center rounded-full text-[17px] font-semibold ${plain ? "bg-white" : "bg-cream"}`}>
    {initialOf(name)}
  </span>
);

const pillLooks = { good: "bg-paid text-paid-ink", wait: "bg-gold text-ink", due: "bg-cream text-ink" };
export function Pill({ look, children }: { look: keyof typeof pillLooks; children: ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold ${pillLooks[look]}`}>{children}</span>;
}

/** One white card holding a list, with a line between its rows. */
export const listStyles = "divide-y divide-line rounded-3xl bg-white px-4 py-1 shadow-card";

export function TickBox({ done, label, onChange }: { done: boolean; label: string; onChange: (done: boolean) => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={label} onClick={() => onChange(!done)} className="-ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full">
      <span className={`flex size-6.5 items-center justify-center rounded-full text-white ${done ? "bg-night" : "border-[1.5px] border-edge bg-white"}`}>{done && <Icon path={icons.check} size={15} weight={2.4} />}</span>
    </button>
  );
}

/** A row in a white card: what it is, its value, and a way to change it. */
export function DetailRow({ icon, name, children, action }: { icon: string; name: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-15.5 items-center gap-3 py-2">
      <span className="text-label">
        <Icon path={icon} size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{name}</p>
        <p className="text-[15px] font-semibold break-words">{children}</p>
      </div>
      {action}
    </div>
  );
}
export const linkStyles = "flex min-h-11 shrink-0 cursor-pointer items-center gap-1 px-1 text-sm font-semibold text-label hover:text-ink";

/** Asks once more before something that can't be undone. */
export function Sureness({ question, error, yes, no = "Keep it", busy, onYes, onNo }: { question: ReactNode; error?: Error | null; yes: string; no?: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] font-semibold break-words">{question}</p>
      <ErrorNote error={error} />
      <div className="grid grid-cols-2 gap-2.5">
        <Button look="danger" className="px-2!" disabled={busy} onClick={onYes}>
          {yes}
        </Button>
        <Button look="outline" className="px-2!" onClick={onNo}>
          {no}
        </Button>
      </div>
    </div>
  );
}

/** Copies text and says so for a moment. The text should also be on screen, in case the phone refuses. */
export function CopyButton({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // It can be copied by hand.
    }
  }
  return (
    <>
      <Button look="outline" icon={copied ? icons.check : icons.copy} className={className} onClick={copy}>
        {copied ? "Copied" : label}
      </Button>
      <span role="status" className="sr-only">
        {copied && "Copied"}
      </span>
    </>
  );
}

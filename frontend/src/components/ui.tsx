"use client";

import Link from "next/link";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

const base =
  "inline-flex min-h-12.5 cursor-pointer items-center justify-center gap-2.5 rounded-full px-5 text-center text-base leading-tight font-semibold transition-colors disabled:opacity-60 lg:min-h-11.5 lg:text-[15px]";
export const buttonStyles = {
  main: `${base} bg-navy text-white hover:bg-navy-dark`,
  soft: `${base} bg-mint text-ink hover:bg-mint-dark`,
  outline: `${base} border border-edge bg-white text-ink hover:bg-soft`,
  danger: `${base} border border-alert bg-white text-alert hover:bg-red-50`,
  text: `${base} text-teal-ink hover:text-ink`,
  dangerText: `${base} text-alert hover:text-ink`,
};
export type Look = keyof typeof buttonStyles;

export function Button({ look = "main", icon, className = "", type = "button", children, ...props }: ComponentProps<"button"> & { look?: Look; icon?: string }) {
  return (
    <button type={type} className={`${buttonStyles[look]} ${className}`} {...props}>
      {icon && <Icon path={icon} size={20} />}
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
  boat: "M12 3v12M12 4l6.5 8H12M12 6.5L6.5 12H12M3.5 16h17l-2.5 4.5H6z",
  calculator: "M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16.5h.01M12 16.5h.01M15 16.5h.01",
  card: "M3.5 6h17v12h-17zM3.5 10h17M7 14.5h3",
  home: "M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z",
  id: "M3.5 5.5h17v13h-17zM8.5 9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM5.8 15.8c.4-1.3 1.4-2 2.7-2s2.3.7 2.7 2M14 10h3.5M14 14h3.5",
  image: "M4.5 4.5h15v15h-15zM4.5 16l4.5-4.5 4 4 2.5-2.5 4 4M15 8.5h.01",
  join: "M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M18.5 8v6M15.5 11h6",
  mail: "M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5",
  note: "M5.5 3.5h13v17h-13zM8.5 8h7M8.5 12h7M8.5 16h4",
  plane: "M20.5 3.5c-1-1-2.6-.8-3.6.2L13.5 7 5 5 3.5 6.5l7 3.5-3.5 3.5-2.5-.5-1 1 3.5 2 2 3.5 1-1-.5-2.5 3.5-3.5 3.5 7L18 18l-2-8.5 3.3-3.4c1-1 1.2-2.6.2-3.6z",
  scooter: "M6 15.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM18 15.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM8.2 17.7h5c0-3 1.3-4.7 3.3-5.2L15 5.5h-2.5M3.5 15c0-2 1-3 3-3h5M5 9.5h5",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3L20.5 20.5",
  swap: "M4 8.5h15M15.5 5l3.5 3.5M20 15.5H5M8.5 19L5 15.5",
  tag: "M3.5 11V4h7l10 10-7 7zM7.5 8h.01",
  tick: "M5 4.5h14v15H5zM8.5 12l2.5 2.5 4.5-5",
  wallet: "M4 7.5h14.5v12H4zM4 7.5l11-4v4M15 12h5.5v3.5H15a1.7 1.7 0 0 1 0-3.5z",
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

/** The space around a screen that lives under the top bar. */
const space = "flex min-h-dvh flex-col gap-4 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] lg:min-h-0 lg:w-full lg:gap-6 lg:px-9 lg:pt-8 lg:pb-12";
/** A form or a short message, which stays narrow on computers. */
export const screenStyles = `${space} lg:mx-auto lg:max-w-2xl`;
/** A page that spreads out on computers. */
export const pageStyles = `${space} lg:max-w-[1240px]`;

/**
 * One column on phones: `top`, then the children, then `bottom`. On computers the children are on
 * the left, with `top` and `bottom` in a narrower column beside them.
 */
export function Columns({ top, bottom, children }: { top?: ReactNode; bottom?: ReactNode; children: ReactNode }) {
  const part = "flex min-w-0 flex-col gap-4 empty:hidden lg:gap-5";
  return (
    <div className={`flex flex-col gap-4 lg:gap-x-6 ${bottom ? "lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]" : "lg:flex-row lg:items-start"}`}>
      {top && <div className={`${part} lg:order-last lg:col-start-2 lg:row-start-1 lg:w-72 lg:shrink-0 xl:w-88`}>{top}</div>}
      <div className={`${part} lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex-1`}>{children}</div>
      {bottom && <div className={`${part} lg:col-start-2 ${top ? "lg:row-start-2" : "lg:row-start-1"}`}>{bottom}</div>}
    </div>
  );
}

const round = "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-soft";

/** Goes to a page, or runs an action when the screen is only a view of the same page. */
export function Back({ to, label = "Back" }: { to: string | (() => void); label?: string }) {
  const styles = `-ml-2.5 ${round} lg:ml-0 lg:w-auto lg:gap-2 lg:rounded-full lg:pr-4 lg:pl-2 lg:-translate-x-2`;
  const content = (
    <>
      <Icon path={icons.back} size={22} />
      <span className="text-[15px] font-semibold max-lg:sr-only">{label}</span>
    </>
  );
  return typeof to === "string" ? (
    <Link href={to} className={styles}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={to} className={styles}>
      {content}
    </button>
  );
}

export const Wordmark = ({ className = "" }: { className?: string }) => <span className={`text-xl font-bold tracking-[-0.02em] ${className}`}>Tripmate</span>;

/** The top of a screen that was opened from another one: the way back, and on phones the name in the middle. */
export const SubTop = ({ to, label }: { to: string | (() => void); label?: string }) => (
  <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center lg:flex">
    <Back to={to} label={label} />
    <Wordmark className="text-center lg:hidden" />
  </div>
);

/** A screen's title. `of` is the trip it belongs to. `action` shows only on computers, where phones have a button at the bottom. */
export function Headline({ of, note, action, children }: { of?: string; note?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const title = (
    <header className="flex min-w-0 flex-col gap-1">
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-balance break-words lg:text-[30px]">
        {of && <span className="max-lg:hidden">{of} — </span>}
        {children}
      </h1>
      {note && <p className="text-[15px] leading-[1.4] break-words text-muted">{note}</p>}
    </header>
  );
  if (!action) return title;
  return (
    <div className="lg:flex lg:items-center lg:justify-between lg:gap-8">
      {title}
      <div className="flex shrink-0 items-center gap-2.5 max-lg:hidden">{action}</div>
    </div>
  );
}

/** A screen that asks for one thing: the way back, a title, and its fields. */
export function FormScreen({ to, back, title, note, children }: { to: string | (() => void); back?: string; title: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <div className={screenStyles}>
      <SubTop to={to} label={back} />
      <div className="mt-2 mb-1 lg:m-0">
        <Headline note={note}>{title}</Headline>
      </div>
      {children}
    </div>
  );
}
export const formStyles = "flex flex-1 flex-col gap-3.5";

/** The main button of a screen. It stays at the bottom on phones. `bar` leaves room for the bottom bar. */
export const Pinned = ({ bar = false, className = "", children }: { bar?: boolean; className?: string; children: ReactNode }) => (
  <div
    className={`sticky z-10 -mx-5 mt-auto flex flex-col gap-2.5 bg-linear-to-t from-ground from-80% to-transparent px-5 pt-5 lg:static lg:m-0 lg:bg-none lg:p-0 ${bar ? "bottom-(--bar) pb-4" : "bottom-0 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"} ${className}`}
  >
    {children}
  </div>
);

export const Heading = ({ children }: { children: ReactNode }) => <h2 className="min-w-0 text-lg leading-snug font-bold tracking-[-0.01em] break-words">{children}</h2>;

/** A small fact with its icon, such as the dates. */
export const Fact = ({ icon, children }: { icon: string; children: ReactNode }) => (
  <span className="flex items-center gap-2">
    <Icon path={icon} size={19} />
    {children}
  </span>
);

/** Quiet reassurance about money, privacy or what happens next. */
export const Sure = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-2.5 text-sm leading-[1.45] text-muted">
    <span className="text-teal-ink">
      <Icon path={icons.sure} size={20} />
    </span>
    <span className="min-w-0 break-words">{children}</span>
  </p>
);

/** Something that needs the person. */
export function Strip({ icon, title, note, ...target }: { icon: string; title: string; note?: ReactNode } & ({ href: string; onClick?: () => void } | { onClick: () => void })) {
  const styles = "flex min-h-13 w-full cursor-pointer items-center gap-3.5 rounded-2xl bg-soft px-4 py-2.5 text-left hover:bg-mint lg:bg-mint lg:hover:bg-mint-dark";
  const content = (
    <>
      <Icon path={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-medium break-words lg:font-semibold">{title}</span>
        {note && <span className="block text-[13px] break-words text-muted">{note}</span>}
      </span>
      <Icon path={icons.next} size={17} weight={2} />
    </>
  );
  return "href" in target ? (
    <Link href={target.href} onClick={target.onClick} className={styles}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={target.onClick} className={styles}>
      {content}
    </button>
  );
}

type Options<T> = { label: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (value: T) => void };

export function Filters<T extends string>({ label, options, value, onChange }: Options<T>) {
  return (
    <div role="group" aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-10.5 shrink-0 cursor-pointer rounded-full border px-4.5 text-[15px] font-medium ${option.value === value ? "border-navy bg-navy text-white" : "border-line bg-soft hover:bg-mint"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Words in a row with a line under the chosen one. */
export function Tabs<T extends string>({ label, options, value, onChange }: Options<T>) {
  return (
    <div role="group" aria-label={label} className="flex border-b-2 border-line lg:gap-8 lg:border-0">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`-mb-0.5 min-h-11.5 flex-1 cursor-pointer border-b-[3px] px-1 text-[17px] whitespace-nowrap lg:flex-none lg:text-base ${option.value === value ? "border-navy font-bold" : "border-transparent font-medium text-muted hover:text-ink"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const Bar = ({ part }: { part: number }) => (
  <span aria-hidden="true" className="block h-3 flex-1 overflow-hidden rounded-full bg-[#d6dfe4]">
    <span className="block h-full rounded-full bg-navy transition-[width] duration-700 lg:bg-teal" style={{ width: `${part * 100}%` }} />
  </span>
);

/** One question in its own box: an icon, a small label, and the answer under it. */
export function Field({ label, icon, children, hint }: { label: string; icon?: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="flex min-w-0 items-start gap-3.5 rounded-2xl border border-edge bg-white px-4 pt-2.5 pb-2 outline-teal has-[:focus-visible]:outline-3">
        {icon && (
          <span className="mt-2">
            <Icon path={icon} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm text-muted">{label}</span>
          {children}
        </span>
      </span>
      {hint && <span className="px-1 text-[13px] leading-[1.4] text-muted">{hint}</span>}
    </label>
  );
}
export const inputStyles = "h-8 w-full min-w-0 appearance-none bg-transparent text-[17px] font-medium outline-none! placeholder:font-normal placeholder:text-muted/85";

export function Select({ children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select {...props} className={`${inputStyles} cursor-pointer truncate pr-7`}>
        {children}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2">
        <Icon path={icons.down} size={18} />
      </span>
    </span>
  );
}

/** Longer words, which the box grows to fit. */
export const TextBox = ({ className = "min-h-16", ...props }: ComponentProps<"textarea">) => (
  <textarea {...props} className={`field-sizing-content w-full resize-none bg-transparent py-1 text-base leading-normal outline-none! placeholder:text-muted/85 ${className}`} />
);

export function ErrorNote({ error, onRetry }: { error: Error | string | null | undefined; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-[#fdebe9] p-4 text-[15px] text-alert">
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

const tints = ["bg-[#f9dcc4]", "bg-[#cfe6f5]", "bg-[#e5dcf5]", "bg-[#d3ecd0]", "bg-[#fbe3a8]", "bg-[#f7d3d9]"];
const tintOf = (name: string) => tints[[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % tints.length];

/** A person, as the first letter of their name on their own colour. */
export const Face = ({ name, className = "size-10 text-base" }: { name: string; className?: string }) => (
  <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-ink ${tintOf(name)} ${className}`}>
    {initialOf(name)}
  </span>
);

/** Who is going, as a few overlapping faces and a count of the rest. */
export function Faces({ names, most = 3, size = "size-10 text-base" }: { names: string[]; most?: number; size?: string }) {
  const shown = names.slice(0, names.length === most + 1 ? most + 1 : most);
  const extra = names.length - shown.length;
  return (
    <span role="img" aria-label={`${names.length} going: ${names.join(", ")}`} className="flex shrink-0 -space-x-2.5">
      {shown.map((name, i) => (
        <Face key={i} name={name} className={`border-2 border-white ${size}`} />
      ))}
      {extra > 0 && <span className={`flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-mint font-semibold text-ink ${size}`}>+{extra}</span>}
    </span>
  );
}

const pillLooks = { good: "bg-good text-good-ink", wait: "bg-amber text-amber-ink", due: "bg-soft text-ink" };
export function Pill({ look, icon, children }: { look: keyof typeof pillLooks; icon?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-semibold ${pillLooks[look]}`}>
      {icon && <Icon path={icon} size={14} weight={2.4} />}
      {children}
    </span>
  );
}

/** A green circle with a tick: this is settled. */
export const Done = ({ label }: { label: string }) => (
  <span role="img" aria-label={label} className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-done text-white">
    <Icon path={icons.check} size={14} weight={2.8} />
  </span>
);

export const cardStyles = "rounded-2xl border border-line bg-white shadow-card";
/** One white card holding a list, with a line between its rows. */
export const listStyles = `divide-y divide-line px-4 py-1 ${cardStyles}`;
/** Rows that are separate cards on phones and share one card on computers. */
export const rowsStyles = "flex flex-col gap-2.5 lg:gap-0 lg:divide-y lg:divide-line lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:px-4 lg:py-1 lg:shadow-card";
export const rowStyles = "max-lg:rounded-2xl max-lg:border max-lg:border-line max-lg:bg-white max-lg:px-4";

/** What a row is about, in a soft circle on computers. */
export const RowIcon = ({ path }: { path: string }) => (
  <span className="flex shrink-0 items-center justify-center lg:size-12 lg:rounded-full lg:bg-soft">
    <Icon path={path} size={25} weight={1.5} />
  </span>
);

export function TickBox({ done, label, onChange }: { done: boolean; label: string; onChange: (done: boolean) => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={label} onClick={() => onChange(!done)} className="-ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full">
      <span className={`flex size-6 items-center justify-center rounded-md text-white ${done ? "bg-done" : "border-[1.5px] border-[#8496a3] bg-white"}`}>{done && <Icon path={icons.check} size={15} weight={2.4} />}</span>
    </button>
  );
}

/** A row in a white card: what it is, its value, and a way to change it. */
export function DetailRow({ icon, name, children, action }: { icon: string; name: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-15.5 items-center gap-3 py-2">
      <span className="text-teal-ink">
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
export const linkStyles = "flex min-h-11 shrink-0 cursor-pointer items-center gap-1 px-1 text-sm font-semibold text-teal-ink hover:text-ink";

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
export function useCopy(text: string) {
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
  return { copied, copy };
}

export function CopyButton({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const { copied, copy } = useCopy(text);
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

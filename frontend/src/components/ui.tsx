"use client";

import Link from "next/link";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-colors disabled:opacity-60";
export const buttonStyles = {
  main: `${base} bg-brand text-white hover:bg-brand-dark`,
  outline: `${base} border border-brand bg-white text-brand hover:bg-mint`,
  danger: `${base} border border-alert bg-white text-alert hover:bg-red-50`,
  text: `${base} text-brand hover:text-brand-dark`,
};

export function Button({
  look = "main",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { look?: keyof typeof buttonStyles }) {
  return <button type={type} className={`${buttonStyles[look]} ${className}`} {...props} />;
}

export function Icon({ path, size = 22, weight = 2 }: { path: string; size?: number; weight?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} className="shrink-0" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
export const icons = { upload: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7", file: "M6 3h8l4 4v14H6zM14 3v4h4", bed: "M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5", train: "M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 11h14M8 21l2-4M16 21l-2-4", back: "M15 5l-7 7 7 7", pencil: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", plus: "M12 5v14M5 12h14", check: "M5 12.5l4.5 4.5L19 7.5", next: "M9 5l7 7-7 7", pin: "M12 21c-4-5-6.5-8-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 13 16 16 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4", logout: "M14 4h5v16h-5M4 12h11M11 8l4 4-4 4", people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5" };

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="-ml-3 flex size-12 items-center justify-center rounded-full hover:bg-soft">
      <Icon path={icons.back} />
    </Link>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-[15px] font-semibold">{label}</span>
      {children}
      {hint && <span className="text-sm text-muted">{hint}</span>}
    </label>
  );
}
export const inputStyles =
  "h-13 w-full min-w-0 appearance-none rounded-2xl border border-edge bg-white px-4 text-base placeholder:text-muted";

export function ErrorNote({ error, onRetry }: { error: Error | string | null | undefined; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-red-50 p-4 text-[15px] text-alert">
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

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="text-[26px] leading-tight font-bold break-words">{children}</h1>;
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="min-w-0 text-lg leading-snug font-bold break-words">{children}</h2>;
}

export const Initial = ({ name }: { name: string }) => (
  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mint text-lg font-bold text-brand">
    {[...name][0]?.toUpperCase()}
  </span>
);

const pillLooks = { good: "bg-mint text-brand-dark", wait: "bg-soft text-ink", due: "bg-sand text-ink" };
export function Pill({ look, children }: { look: keyof typeof pillLooks; children: ReactNode }) {
  return <span className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold ${pillLooks[look]}`}>{children}</span>;
}

export function TickBox({ done, label, onChange }: { done: boolean; label: string; onChange: (done: boolean) => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={label} onClick={() => onChange(!done)} className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
      <span className={`flex size-7 items-center justify-center rounded-lg border-2 border-brand text-white ${done ? "bg-brand" : "bg-white"}`}>{done && <Icon path={icons.check} size={17} weight={3} />}</span>
    </button>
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
      <Button look="outline" className={className} onClick={copy}>
        {copied ? "Copied" : label}
      </Button>
      <span role="status" className="sr-only">
        {copied && "Copied"}
      </span>
    </>
  );
}

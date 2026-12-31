"use client";

import Link from "next/link";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-base font-bold transition-colors disabled:opacity-60";
export const buttonStyles = {
  main: `${base} min-h-13.5 bg-sun text-ink hover:bg-sun-dark`,
  solid: `${base} bg-brand text-white hover:bg-brand-dark`,
  outline: `${base} border-2 border-brand bg-white text-brand hover:bg-soft`,
  danger: `${base} border-2 border-alert bg-white text-alert hover:bg-red-50`,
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
export const icons = { back: "M15 5l-7 7 7 7", pencil: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", plus: "M12 5v14M5 12h14", check: "M5 12.5l4.5 4.5L19 7.5", next: "M9 5l7 7-7 7", people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5" };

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
  "h-13 w-full min-w-0 appearance-none rounded-2xl border-[1.5px] border-edge bg-white px-4 text-base placeholder:text-muted";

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
  return <h1 className="display text-4xl leading-none break-words">{children}</h1>;
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="display min-w-0 text-[22px] leading-tight break-words">{children}</h2>;
}

"use client";

import type { Cover } from "@tripmate/shared";
import Link from "next/link";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold transition-colors disabled:opacity-60";
export const buttonStyles = {
  solid: `${base} bg-brand text-white hover:bg-brand-dark`,
  outline: `${base} border border-edge bg-white hover:bg-soft`,
  danger: `${base} border border-alert bg-white text-alert hover:bg-red-50`,
};

export function Button({
  look = "solid",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { look?: keyof typeof buttonStyles }) {
  return <button type={type} className={`${buttonStyles[look]} ${className}`} {...props} />;
}

export function Icon({ path, size = 22 }: { path: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
export const icons = { back: "M15 5l-7 7 7 7", pencil: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", close: "M6 6l12 12M18 6L6 18" };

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
  "h-12 w-full min-w-0 appearance-none rounded-xl border border-edge bg-white px-3.5 text-base placeholder:text-muted";

export function ErrorNote({ error, onRetry }: { error: Error | string | null | undefined; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl bg-red-50 p-4 text-[15px] text-alert">
      {typeof error === "string" ? error : error.message}
      {onRetry && (
        <Button look="outline" className="text-ink" onClick={onRetry}>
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

export const coverNames: Record<Cover, string> = {
  beach: "Beach",
  palace: "City",
  hills: "Hills",
  forest: "Forest",
  mountains: "Mountains",
};

export function CoverImage({ cover, className = "" }: { cover: Cover; className?: string }) {
  return <img src={`/covers/${cover}.svg`} alt="" className={`block w-full object-cover ${className}`} />;
}

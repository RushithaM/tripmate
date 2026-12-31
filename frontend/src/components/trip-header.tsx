"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { countdown, countdownParts, tripDates } from "@/lib/dates";
import { artOfCover, Picture } from "./picture";
import { Icon, icons } from "./ui";

type Shown = Pick<Trip, "place" | "startDate" | "endDate" | "cover" | "photo">;

/** The trip's photo with its name on top, used on cards and at the top of a trip. */
export function TripHero({ trip, title, note, className = "", children }: { trip: Shown; title?: string; note?: ReactNode; className?: string; children?: ReactNode }) {
  const [big, small] = countdownParts(trip);
  return (
    <div className={`relative overflow-hidden text-white ${className}`}>
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} first className="absolute inset-0 size-full" />
      <div className="scrim absolute inset-0" />
      {children}
      <div className="absolute inset-x-5 bottom-4.5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className={`leading-tight font-bold break-words ${(title ?? trip.place).length > 14 ? "text-2xl" : "text-[32px]"}`}>{title ?? trip.place}</h1>
          <p className="mt-0.5 text-[15px] font-medium">{tripDates(trip)}</p>
          {note}
        </div>
        {big ? (
          <p className="flex size-19 shrink-0 flex-col items-center justify-center rounded-full border-2 border-white bg-black/35 text-center">
            <span className="sr-only">{countdown(trip)}</span>
            <span aria-hidden="true" className="text-[22px] leading-none font-bold">
              {big}
            </span>
            <span aria-hidden="true" className="mt-1 text-[11px] leading-none font-semibold">
              days left
            </span>
          </p>
        ) : (
          small && <p className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-brand">{small}</p>
        )}
      </div>
    </div>
  );
}

/** The photo and tabs shared by every screen of a trip. */
export function TripHeader({ trip, tab }: { trip: Trip; tab: "plan" | "money" | "todo" | "people" }) {
  const round = "flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-card hover:bg-soft";
  const tabs = [
    { key: "plan", label: "Plan", href: `/trips/${trip.id}`, badge: 0 },
    { key: "money", label: "Money", href: `/trips/${trip.id}/money`, badge: trip.toConfirm, badgeLabel: "to confirm" },
    { key: "todo", label: "To do", href: `/trips/${trip.id}/todo`, badge: 0 },
    { key: "people", label: "Friends", href: `/trips/${trip.id}/people`, badge: trip.asking, badgeLabel: "asking to join" },
  ];
  return (
    <header>
      <TripHero
        trip={trip}
        className="h-72"
        note={
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
            <Icon path={icons.people} size={17} />
            {trip.going === 1 ? "Just you so far" : `${trip.going} going`}
          </p>
        }
      >
        <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+1rem)] flex justify-between">
          <Link href="/" aria-label="Back to my trips" className={round}>
            <Icon path={icons.back} />
          </Link>
          <Link href={`/trips/${trip.id}/edit`} aria-label="Edit trip" className={round}>
            <Icon path={icons.pencil} size={20} />
          </Link>
        </div>
      </TripHero>
      <nav aria-label="Trip" className="flex gap-7 border-b border-line bg-white px-5">
        {tabs.map(({ key, label, href, badge, badgeLabel }) => (
          <Link
            key={key}
            href={href}
            replace
            aria-current={tab === key ? "page" : undefined}
            className={`-mb-px flex min-h-12 items-center gap-2 border-b-[3px] text-[15px] font-semibold ${tab === key ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
            {badge > 0 && (
              <span className="flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-white">
                {badge}
                <span className="sr-only"> {badgeLabel}</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
    </header>
  );
}

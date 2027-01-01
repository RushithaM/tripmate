"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { artOfCover, Picture } from "./picture";
import { pillDates } from "@/lib/dates";
import { Back, Icon, icons, roundStyles } from "./ui";

type Item = { key: string; label: string; icon: string; href: string; badge?: number };
type Plus = { label: string } & ({ href: string } | { onClick: () => void });

function BottomBar({ items, current, plus, replace = false }: { items: Item[]; current: string; plus: Plus; replace?: boolean }) {
  const plusStyles = "-mt-5 -mb-1 mx-1.5 flex size-15.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gold shadow-plus hover:bg-gold-dark";
  const half = items.length / 2;
  const link = ({ key, label, icon, href, badge = 0 }: Item) => (
    <Link
      key={key}
      href={href}
      replace={replace}
      aria-current={key === current ? "page" : undefined}
      className={`relative flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-xs ${key === current ? "font-bold text-label" : "font-medium text-muted hover:text-ink"}`}
    >
      <Icon path={icon} />
      {label}
      {badge > 0 && (
        <span className="absolute top-0 left-1/2 ml-1.5 h-4.5 min-w-4.5 rounded-full bg-night px-1 text-center text-[11px] leading-4.5 font-bold text-white">
          {badge}
          <span className="sr-only"> to confirm</span>
        </span>
      )}
    </Link>
  );
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-xl px-3.5 lg:hidden pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      <div className="flex items-center rounded-full bg-white px-2 py-2 shadow-bar">
        {items.slice(0, half).map(link)}
        {"href" in plus ? (
          <Link href={plus.href} aria-label={plus.label} className={plusStyles}>
            <Icon path={icons.plus} size={27} />
          </Link>
        ) : (
          <button type="button" onClick={plus.onClick} aria-label={plus.label} className={plusStyles}>
            <Icon path={icons.plus} size={27} />
          </button>
        )}
        {items.slice(half).map(link)}
      </div>
    </nav>
  );
}

export const HomeBar = ({ current }: { current: "trips" | "profile" }) => (
  <BottomBar
    current={current}
    plus={{ label: "Add a trip", href: "/trips/new" }}
    items={[
      { key: "trips", label: "Trips", icon: icons.case, href: "/" },
      { key: "profile", label: "Profile", icon: icons.person, href: "/profile" },
    ]}
  />
);

export const TripBar = ({ trip, current, plus }: { trip: Trip; current: "plan" | "money" | "documents" | "todo"; plus: Plus }) => (
  <BottomBar
    replace
    current={current}
    plus={plus}
    items={[
      { key: "plan", label: "Plan", icon: icons.calendar, href: `/trips/${trip.id}` },
      { key: "money", label: "Money", icon: icons.rupee, href: `/trips/${trip.id}/money`, badge: trip.toConfirm },
      { key: "documents", label: "Documents", icon: icons.file, href: `/trips/${trip.id}/documents` },
      { key: "todo", label: "To do", icon: icons.list, href: `/trips/${trip.id}/todo` },
    ]}
  />
);

/** The top of a trip's screens on phones: back, which trip this is, and who is coming. */
export function TripTop({ trip, on }: { trip: Trip; on?: "people" }) {
  return (
    <div className="flex items-center gap-2.5 lg:hidden">
      <Back to={on ? `/trips/${trip.id}` : "/"} label={on ? "Back to the plan" : "Back to my trips"} />
      <Link href={`/trips/${trip.id}`} replace aria-label={`Plan for ${trip.place}`} className="flex min-h-11.5 min-w-0 items-center gap-2.5 rounded-full bg-white py-1 pr-4.5 pl-1.5 shadow-card hover:bg-soft">
        <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-9 rounded-full" />
        <span className="truncate text-sm font-semibold">{[trip.place, pillDates(trip)].filter(Boolean).join(", ")}</span>
      </Link>
      <Link
        href={`/trips/${trip.id}/people`}
        aria-current={on ? "page" : undefined}
        aria-label={`People: ${trip.going} going${trip.asking > 0 ? `, ${trip.asking} asking to join` : ""}`}
        className={`relative ml-auto ${roundStyles.light}`}
      >
        <Icon path={icons.people} size={20} />
        {trip.asking > 0 && <span className="absolute -top-1 -right-1 h-4.5 min-w-4.5 rounded-full bg-night px-1 text-center text-[11px] leading-4.5 font-bold text-white">{trip.asking}</span>}
      </Link>
    </div>
  );
}

"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { HomeBar } from "@/components/bottom-bar";
import { Guard } from "@/components/guard";
import { artOfCover, Picture } from "@/components/picture";
import { ErrorNote, Filters, Headline, Icon, icons, initialOf, Loading, pageStyles, Strip } from "@/components/ui";
import { useFindPhotos, useMe, useTrips } from "@/lib/api";
import { daysAway, pillDates, today, tripDates } from "@/lib/dates";

export default function Home() {
  return (
    <Guard>
      <MyTrips />
    </Guard>
  );
}

type Shown = "upcoming" | "ideas" | "past";
const filters: { value: Shown; label: string; icon: string }[] = [
  { value: "upcoming", label: "Upcoming", icon: icons.calendar },
  { value: "ideas", label: "Ideas", icon: icons.bulb },
  { value: "past", label: "Past", icon: icons.clock },
];
const empty: Record<Shown, string> = {
  upcoming: "Trips with dates show here.",
  ideas: "Somewhere you’d like to go one day? Add it without dates and it waits here.",
  past: "Trips move here once they’re over.",
};
const numbers = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

function MyTrips() {
  const { data: trips, error, refetch } = useTrips();
  const { me } = useMe();
  const [shown, setShown] = useState<Shown>("upcoming");
  useFindPhotos(trips);
  if (!trips && !error) return <Loading />;

  const now = today();
  const all = trips ?? [];
  const groups: Record<Shown, Trip[]> = {
    upcoming: all.filter((t) => t.endDate && t.endDate >= now),
    ideas: all.filter((t) => !t.endDate),
    past: all.filter((t) => t.endDate && t.endDate < now).reverse(),
  };
  const [next, ...later] = groups.upcoming;
  const list = shown === "upcoming" ? later : groups[shown];

  return (
    <div className={`${pageStyles} max-lg:gap-5! pb-32`}>
      <div className="flex items-center justify-between lg:hidden">
        <span className="text-[17px] font-semibold tracking-[0.14em]">TRIPMATE</span>
        <Link href="/profile" aria-label="Your profile" className="flex size-11.5 items-center justify-center rounded-full bg-cream text-[17px] font-semibold hover:bg-trail">
          {me.data ? initialOf(me.data.name) : <Icon path={icons.person} size={20} />}
        </Link>
      </div>

      {error && !trips ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <Welcome next={next} later={later.length} now={now} />
            <Link href="/trips/new" className="flex h-15 shrink-0 items-center lg:w-90 gap-2.5 rounded-full bg-white pr-1.5 pl-4.5 shadow-card hover:bg-soft">
              <span className="text-label">
                <Icon path={icons.pin} size={20} />
              </span>
              <span className="flex-1 text-[15px] text-muted">Where to next?</span>
              <span className="flex size-11.5 items-center justify-center rounded-full bg-night text-white">
                <Icon path={icons.arrow} size={20} />
              </span>
            </Link>
          </div>
          <Filters label="Which trips" options={filters} value={shown} onChange={setShown} />
          <div className="flex flex-col gap-3">
            {shown === "upcoming" && next && <NextTrip trip={next} now={now} />}
            {shown === "upcoming" && (
              <div className="grid gap-3 empty:hidden lg:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]">
                {groups.upcoming.map((trip) => (
                  <Waiting key={trip.id} trip={trip} />
                ))}
              </div>
            )}
            {groups[shown].length === 0 && <p className="py-3 text-[15px] text-muted">{empty[shown]}</p>}
            {list.length > 0 && (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {list.map((trip, i) => (
                  <SmallTrip key={trip.id} trip={trip} now={now} wide={i === list.length - 1 && list.length % 2 === 1} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
      <HomeBar current="trips" />
    </div>
  );
}

function Welcome({ next, later, now }: { next: Trip | undefined; later: number; now: string }) {
  if (!next) {
    return (
      <Headline big note="Add a place to start planning, with or without dates.">
        Where to <em>first</em>?
      </Headline>
    );
  }
  const days = daysAway(next, now)!;
  const note = later === 0 ? "Everything for it is in one place." : `${numbers[later] ?? later} more ${later === 1 ? "trip is" : "trips are"} lined up after it.`;
  return (
    <Headline big note={note}>
      {days > 1 ? (
        <>
          {next.place} is only <em>{days} days</em> away
        </>
      ) : days === 1 ? (
        <>
          {next.place} starts <em>tomorrow</em>
        </>
      ) : days === 0 ? (
        <>
          {next.place} starts <em>today</em>
        </>
      ) : (
        <>
          You’re on your <em>{next.place}</em> trip
        </>
      )}
    </Headline>
  );
}

/** A trip's photo as a card that opens it. */
function PhotoCard({ trip, first, className, children }: { trip: Trip; first?: boolean; className: string; children: ReactNode }) {
  return (
    <Link href={`/trips/${trip.id}`} aria-label={`Open ${trip.place}`} className={`relative block overflow-hidden rounded-[28px] text-white ${className}`}>
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} first={first} className="size-full" />
      <span className="scrim absolute inset-0" />
      {children}
    </Link>
  );
}

function NextTrip({ trip, now }: { trip: Trip; now: string }) {
  const friends = trip.friends ?? []; // missing from trips saved on the phone by an older version
  const extra = friends.length - 3;
  const face = "flex size-9.5 items-center justify-center rounded-full border-2 border-white text-sm font-semibold";
  return (
    <PhotoCard trip={trip} first className="h-57.5 lg:h-95">
      <span className="absolute top-3.5 left-3.5 flex h-8.5 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold tracking-wider text-label uppercase">
        <Icon path={icons.case} size={16} />
        {trip.startDate! <= now ? "On now" : "Next trip"}
      </span>
      <span className="absolute inset-x-5 bottom-4.5 flex items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="line-clamp-2 text-[28px] leading-[1.2] font-semibold break-words">{trip.place}</span>
          <span className="mt-0.5 block text-[15px]">{tripDates(trip)}</span>
        </span>
        {friends.length > 0 && (
          <span aria-hidden="true" className="flex shrink-0 -space-x-2.5">
            {friends.slice(0, 3).map((name, i) => (
              <span key={i} className={`${face} bg-cream text-ink`}>
                {initialOf(name)}
              </span>
            ))}
            {extra > 0 && <span className={`${face} bg-night text-[13px]`}>+{extra}</span>}
          </span>
        )}
      </span>
    </PhotoCard>
  );
}

function SmallTrip({ trip, now, wide }: { trip: Trip; now: string; wide: boolean }) {
  const days = daysAway(trip, now);
  const line = days === null ? "No dates yet" : days > 0 ? `${pillDates(trip)}, ${days} days` : tripDates(trip);
  return (
    <PhotoCard trip={trip} className={wide ? "col-span-2 h-30 lg:col-span-1 lg:h-52" : "h-34.5 lg:h-52"}>
      <span className="absolute inset-x-3.5 bottom-3">
        <span className="line-clamp-2 text-[19px] leading-[1.2] font-semibold break-words">{trip.place}</span>
        <span className="mt-0.5 block text-[13px] text-glow-soft">{line}</span>
      </span>
    </PhotoCard>
  );
}

/** What waits for the organiser on a trip: payments to check and friends to approve. */
function Waiting({ trip }: { trip: Trip }) {
  return (
    <>
      {trip.toConfirm > 0 && (
        <Strip
          icon={icons.rupee}
          href={`/trips/${trip.id}/money`}
          title={trip.toConfirm === 1 ? "1 payment to confirm" : `${trip.toConfirm} payments to confirm`}
          note={trip.toConfirm === 1 && trip.saysPaid ? `${trip.saysPaid} says they paid for ${trip.place}` : `For ${trip.place}`}
        />
      )}
      {trip.asking > 0 && (
        <Strip icon={icons.people} href={`/trips/${trip.id}/people`} title={trip.asking === 1 ? "1 friend wants to join" : `${trip.asking} friends want to join`} note={`For ${trip.place}`} />
      )}
    </>
  );
}

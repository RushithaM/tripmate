"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { artOfCover, Picture } from "@/components/picture";
import { nextTrip, PhoneTop, waitingOn } from "@/components/shell";
import { buttonStyles, cardStyles, ErrorNote, Fact, Faces, Heading, Icon, icons, Loading, pageStyles, Pinned, Strip, Tabs } from "@/components/ui";
import { useFindPhotos, useMe, useTrips } from "@/lib/api";
import { countdown, daysAway, pillDates, today } from "@/lib/dates";
import { goaBeach } from "@/lib/general-photos";

export default function Home() {
  return (
    <Guard>
      <MyTrips />
    </Guard>
  );
}

type Shown = "upcoming" | "ideas" | "past";
const empty: Record<Shown, string> = {
  upcoming: "Your other trips with dates show here.",
  ideas: "Somewhere you’d like to go one day? Create a trip without dates and it waits here.",
  past: "Trips move here once they’re over.",
};

function MyTrips() {
  const { data: trips, error, refetch } = useTrips();
  const [shown, setShown] = useState<Shown>("upcoming");
  const you = useMe().me.data?.name ?? "You";
  useFindPhotos(trips);
  if (!trips && !error) return <Loading />;
  if (!trips) {
    return (
      <div className={pageStyles}>
        <PhoneTop />
        <ErrorNote error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  const now = today();
  const next = nextTrip(trips);
  const groups: Record<Shown, Trip[]> = {
    upcoming: trips.filter((t) => t.endDate && t.endDate >= now && t !== next),
    ideas: trips.filter((t) => !t.endDate),
    past: trips.filter((t) => t.endDate && t.endDate < now).reverse(),
  };
  const waiting = trips.flatMap(waitingOn);
  const tab = (value: Shown, label: string) => ({ value, label: groups[value].length > 0 ? `${label} (${groups[value].length})` : label });
  return (
    <div className="flex min-h-dvh flex-col lg:min-h-[calc(100dvh-4rem)]">
      <NextTrip trip={next} now={now} you={you} />
      {/* The sheet slides over the foot of the photo. */}
      <div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-[28px] bg-ground px-5 pt-3 lg:-mt-10 lg:gap-5 lg:rounded-t-[32px] lg:px-9 lg:pt-5 lg:pb-12">
        <div className="lg:flex lg:items-center lg:justify-between">
          <Tabs label="Which trips" value={shown} onChange={setShown} options={[tab("upcoming", "Upcoming"), tab("ideas", "Ideas"), tab("past", "Past")]} />
          <Link href="/trips/new" className={`${buttonStyles.main} max-lg:hidden`}>
            <Icon path={icons.plus} size={20} />
            Create trip
          </Link>
        </div>
        <div className={waiting.length > 0 ? "flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]" : ""}>
          {groups[shown].length === 0 ? (
            <p className="py-2 text-[15px] text-muted">{empty[shown]}</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] lg:gap-5">
              {groups[shown].map((trip) => (
                <li key={trip.id}>
                  <TripRow trip={trip} you={you} />
                </li>
              ))}
            </ul>
          )}
          {waiting.length > 0 && (
            <section aria-label="Pending actions" className="flex flex-col gap-2.5 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-4 lg:shadow-card">
              <div className="max-lg:hidden">
                <Heading>Pending actions</Heading>
              </div>
              {waiting.map(({ place, ...item }) => (
                <Strip key={item.href} {...item} note={`For ${place}`} />
              ))}
            </section>
          )}
        </div>
        <Pinned className="lg:hidden">
          <Link href="/trips/new" className={buttonStyles.main}>
            <Icon path={icons.plus} />
            Create trip
          </Link>
        </Pinned>
      </div>
    </div>
  );
}

const names = (trip: Trip, you: string) => [you, ...(trip.friends ?? [])]; // missing from trips saved on the phone by an older version

/** The next trip, filling the top of the screen with its photo. */
function NextTrip({ trip, now, you }: { trip: Trip | undefined; now: string; you: string }) {
  const days = trip ? daysAway(trip, now)! : 0;
  return (
    <section className="relative isolate flex h-[clamp(350px,48dvh,460px)] flex-col px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-14 text-white lg:h-[clamp(340px,48dvh,500px)] lg:px-12 lg:pt-0 lg:pb-20">
      <Picture photo={trip ? trip.photo : goaBeach} art={trip ? artOfCover(trip.cover) : "/art/goa.svg"} wide first className="absolute! inset-0 -z-10" />
      <div className="scrim lg:scrim-side absolute inset-0 -z-10" />
      <PhoneTop over />
      {trip ? (
        <div className="mt-auto flex items-end justify-between gap-6 lg:my-auto lg:items-center">
          <div className="flex min-w-0 flex-col items-start gap-2.5">
            <p className="text-sm font-semibold tracking-wide uppercase max-lg:hidden">{days <= 0 ? "On now" : "Upcoming trip"}</p>
            <h1 className="text-[48px] leading-none font-bold tracking-[-0.03em] break-words lg:text-[56px]">
              <Link href={`/trips/${trip.id}`} className="after:absolute after:inset-0">
                {trip.place}
              </Link>
            </h1>
            <p className="text-xl font-medium lg:hidden">{pillDates(trip)}</p>
            <div className="text-lg font-medium max-lg:hidden">
              <Fact icon={icons.calendar}>{pillDates(trip)}</Fact>
            </div>
            <p className="glass flex items-center gap-2 rounded-full px-3.5 py-1.5 font-medium lg:hidden">
              <Icon path={icons.calendar} size={18} />
              {countdown(trip, now)}
            </p>
            <Faces names={names(trip, you)} />
          </div>
          {days > 0 && (
            <p className="glass flex shrink-0 flex-col items-center rounded-3xl px-6 py-4 text-lg font-medium max-lg:hidden">
              <span className="text-5xl leading-none font-bold">{days}</span>
              {days === 1 ? "day to go" : "days to go"}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-auto lg:my-auto">
          <h1 className="text-[44px] leading-none font-bold tracking-[-0.03em] lg:text-[56px]">Where to first?</h1>
          <p className="mt-2.5 text-lg font-medium">Create a trip, with or without dates.</p>
        </div>
      )}
    </section>
  );
}

function TripRow({ trip, you }: { trip: Trip; you: string }) {
  return (
    <Link href={`/trips/${trip.id}`} className={`flex items-center gap-4.5 pr-4 hover:bg-soft lg:p-3.5 ${cardStyles} max-lg:overflow-hidden`}>
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="h-21 w-25 lg:size-29 lg:rounded-xl" />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 lg:gap-2">
        <span className="line-clamp-2 text-lg leading-tight font-bold break-words">{trip.place}</span>
        <span className="text-base text-muted lg:hidden">{pillDates(trip) || "No dates yet"}</span>
        <span className="text-[15px] max-lg:hidden">
          <Fact icon={icons.calendar}>{pillDates(trip) || "No dates yet"}</Fact>
        </span>
        <span className="max-lg:hidden">
          <Faces names={names(trip, you)} most={2} size="size-8 text-xs" />
        </span>
      </span>
      <Icon path={icons.next} size={18} weight={2} />
    </Link>
  );
}

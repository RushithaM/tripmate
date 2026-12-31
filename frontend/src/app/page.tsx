"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { Guard } from "@/components/guard";
import { artOfCover, PhotoCredits, Picture } from "@/components/picture";
import { TripHero } from "@/components/trip-header";
import { Button, ErrorNote, Heading, Icon, icons, Loading, Title } from "@/components/ui";
import { useFindPhotos, useTrips } from "@/lib/api";
import { countdown, shortTripDates, today, tripDates } from "@/lib/dates";
import { useSession } from "@/lib/session";

export default function Home() {
  return (
    <Guard>
      <MyTrips />
    </Guard>
  );
}

function MyTrips() {
  const { signOut } = useSession();
  const { data: trips, error, refetch } = useTrips();
  useFindPhotos(trips);
  if (!trips && !error) return <Loading />;

  const now = today();
  const all = trips ?? [];
  const [next, ...later] = all.filter((t) => t.endDate && t.endDate >= now);
  const ideas = all.filter((t) => !t.endDate);
  const past = all.filter((t) => t.endDate && t.endDate < now).reverse();
  const years = [...new Set(later.map((t) => t.startDate!.slice(0, 4)))];

  return (
    <div className="flex min-h-dvh flex-col gap-7 px-5 pt-8 pb-6">
      <header className="-mb-2 flex items-center justify-between gap-3">
        <Title>My trips</Title>
        <Link href="/trips/new" className="flex min-h-11 items-center gap-1.5 rounded-full bg-mint pr-4.5 pl-3.5 text-[15px] font-bold text-brand hover:bg-line">
          <Icon path={icons.plus} size={18} weight={2.5} />
          Add trip
        </Link>
      </header>

      {error && !trips && <ErrorNote error={error} onRetry={() => refetch()} />}

      {trips?.length === 0 && (
        <section className="overflow-hidden rounded-3xl bg-white shadow-card">
          <Picture photo={null} art="/art/goa.svg" className="h-56 w-full" />
          <div className="flex flex-col gap-1.5 p-5">
            <Heading>Where to first?</Heading>
            <p className="text-muted">Add a trip with dates, or save a place as an idea for later.</p>
          </div>
        </section>
      )}

      {next && <NextTrip trip={next} />}
      {years.map((year) => (
        <Group key={year} title={`Later in ${year}`}>
          {later
            .filter((t) => t.startDate!.startsWith(year))
            .map((trip) => (
              <Row key={trip.id} trip={trip} line={shortTripDates(trip)} extra={countdown(trip, now)} />
            ))}
        </Group>
      ))}
      {ideas.length > 0 && (
        <Group title="Ideas, no dates yet">
          {ideas.map((trip) => (
            <Row key={trip.id} trip={trip} line="Add dates" />
          ))}
        </Group>
      )}
      {past.length > 0 && (
        <Group title="Past trips">
          {past.map((trip) => (
            <Row key={trip.id} trip={trip} line={tripDates(trip)} />
          ))}
        </Group>
      )}

      <footer className="mt-auto flex flex-col">
        <PhotoCredits items={all.map((t) => ({ name: t.place, photo: t.photo }))} />
        <Button look="text" onClick={signOut}>
          Log out
        </Button>
      </footer>
    </div>
  );
}

const askingText = (n: number) => (n === 1 ? "1 friend is asking to join" : `${n} friends are asking to join`);

const confirmText = (n: number) => (n === 1 ? "1 payment to confirm" : `${n} payments to confirm`);

function NextTrip({ trip }: { trip: Trip }) {
  const link = "flex min-h-14 flex-1 items-center justify-center gap-2 text-[15px] font-semibold hover:bg-soft";
  return (
    <section aria-label="Next trip" className="overflow-hidden rounded-3xl bg-white shadow-card">
      <Link href={`/trips/${trip.id}`} aria-label={`Open ${trip.place}`} className="block">
        <TripHero trip={trip} className="h-76">
          <span className="absolute top-4 left-4 rounded-full bg-mint px-3 py-1.5 text-[13px] font-bold text-brand-dark">Next trip</span>
        </TripHero>
      </Link>
      <div className="flex divide-x divide-line">
        <Link href={`/trips/${trip.id}`} className={link}>
          <span className="text-brand">
            <Icon path={icons.calendar} size={20} />
          </span>
          Plan
        </Link>
        <Link href={`/trips/${trip.id}/people`} className={link}>
          <span className="text-brand">
            <Icon path={icons.people} size={20} />
          </span>
          {trip.going > 1 ? `${trip.going} going` : "Invite friends"}
        </Link>
      </div>
      {trip.toConfirm > 0 && (
        <Link href={`/trips/${trip.id}/money`} className="flex min-h-12 items-center justify-between gap-3 bg-sand px-5 text-[15px] font-semibold">
          {confirmText(trip.toConfirm)}
          <Icon path={icons.next} size={18} />
        </Link>
      )}
      {trip.asking > 0 && (
        <Link href={`/trips/${trip.id}/people`} className="flex min-h-12 items-center justify-between gap-3 bg-mint px-5 text-[15px] font-semibold text-brand-dark">
          {askingText(trip.asking)}
          <Icon path={icons.next} size={18} />
        </Link>
      )}
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <Heading>{title}</Heading>
      {children}
    </section>
  );
}

function Row({ trip, line, extra }: { trip: Trip; line: string; extra?: string }) {
  return (
    <Link href={`/trips/${trip.id}`} className="flex items-center gap-4 rounded-2xl bg-white p-2.5 shadow-card hover:bg-soft">
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-19 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-bold break-words">{trip.place}</h3>
        <p className="text-sm text-muted">{line}</p>
        {extra && <p className="mt-0.5 text-sm font-semibold text-brand">{extra}</p>}
        {trip.asking > 0 && <p className="text-sm font-semibold">{askingText(trip.asking)}</p>}
        {trip.toConfirm > 0 && <p className="text-sm font-semibold">{confirmText(trip.toConfirm)}</p>}
      </div>
      <span className="pr-1.5 text-muted">
        <Icon path={icons.next} size={18} />
      </span>
    </Link>
  );
}

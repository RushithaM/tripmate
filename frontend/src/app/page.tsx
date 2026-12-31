"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { Guard } from "@/components/guard";
import { artOfCover, Picture } from "@/components/picture";
import { Button, buttonStyles, ErrorNote, Heading, Icon, icons, Loading, Title } from "@/components/ui";
import { useFindPhotos, useTrips } from "@/lib/api";
import { countdown, countdownParts, shortTripDates, today, tripDates } from "@/lib/dates";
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
    <div className="flex flex-col gap-7 px-4 pt-9 pb-8">
      <header className="-mb-2.5 flex items-center justify-between gap-3 px-1">
        <Title>My trips</Title>
        <Link href="/trips/new" className={`${buttonStyles.solid} pl-4 text-[15px]`}>
          <Icon path={icons.plus} size={18} weight={2.6} />
          Add trip
        </Link>
      </header>

      {error && !trips && <ErrorNote error={error} onRetry={() => refetch()} />}

      {trips?.length === 0 && (
        <section className="overflow-hidden rounded-[30px] bg-white">
          <Picture photo={null} art="/art/goa.svg" className="h-56 w-full" />
          <div className="flex flex-col gap-1.5 p-5">
            <Heading>Where to first?</Heading>
            <p className="text-muted">Add a trip with dates, or save a place as an idea for later.</p>
          </div>
        </section>
      )}

      {next && <Ticket trip={next} now={now} />}
      {years.map((year) => (
        <section key={year} className="flex flex-col gap-3.5">
          <div className="px-1">
            <Heading>Later in {year}</Heading>
          </div>
          {later
            .filter((t) => t.startDate!.startsWith(year))
            .map((trip) => (
              <Row key={trip.id} trip={trip} now={now} />
            ))}
        </section>
      ))}
      <TripList title="Ideas, no dates yet" trips={ideas} dashed />
      <TripList title="Past trips" trips={past} />

      <Button look="text" className="text-[15px]" onClick={signOut}>
        Log out
      </Button>
    </div>
  );
}

const askingText = (n: number) => (n === 1 ? "1 friend is asking to join" : `${n} friends are asking to join`);

/** The next trip, drawn as a ticket with a tear line. */
function Ticket({ trip, now }: { trip: Trip; now: string }) {
  const [big, small] = countdownParts(trip, now);
  const notch = "absolute -top-3 size-[22px] rounded-full bg-ground";
  return (
    <section aria-label="Next trip">
      <Link href={`/trips/${trip.id}`} className="block overflow-hidden rounded-[30px] bg-brand text-white hover:bg-brand-dark">
        <Picture photo={trip.photo} art={artOfCover(trip.cover)} className="h-75 w-full object-[50%_60%]" />
        <div className="relative flex flex-col gap-3.5 border-t-2 border-dashed border-ground px-5.5 pt-5 pb-5.5">
          <span className={`${notch} -left-[11px]`} />
          <span className={`${notch} -right-[11px]`} />
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h2 className={`display leading-[.95] break-words ${trip.place.length > 9 ? "text-[34px]" : "text-5xl"}`}>{trip.place}</h2>
              <p className="text-pale">{tripDates(trip)}</p>
            </div>
            <p className="flex shrink-0 flex-col items-end gap-1 text-[15px] font-semibold text-sun">
              {big && <span className="display text-5xl leading-[.95]">{big}</span>}
              {small}
            </p>
          </div>
          {trip.asking > 0 && <p className="text-[15px] font-semibold text-sun">{askingText(trip.asking)}</p>}
        </div>
      </Link>
    </section>
  );
}

function Row({ trip, now }: { trip: Trip; now: string }) {
  return (
    <Link href={`/trips/${trip.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-2.5 hover:bg-soft">
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} small className="size-26 shrink-0 rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="display text-[25px] leading-[1.1] break-words">{trip.place}</h3>
        <p className="text-[15px] text-muted">{shortTripDates(trip)}</p>
        <p className="mt-1.5 text-sm font-semibold text-brand">{countdown(trip, now)}</p>
        {trip.asking > 0 && <p className="text-sm font-semibold">{askingText(trip.asking)}</p>}
      </div>
      <span className="pr-1.5 text-muted">
        <Icon path={icons.next} size={20} />
      </span>
    </Link>
  );
}

function TripList({ title, trips, dashed = false }: { title: string; trips: Trip[]; dashed?: boolean }) {
  if (trips.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <div className="px-1">
        <Heading>{title}</Heading>
      </div>
      {trips.map((trip) => (
        <Link
          key={trip.id}
          href={`/trips/${trip.id}`}
          className={`flex min-h-15 items-center justify-between gap-4 rounded-[20px] px-4.5 py-3 ${dashed ? "border-2 border-dashed border-edge hover:border-brand" : "bg-soft hover:bg-line"}`}
        >
          <span className="min-w-0 text-[17px] font-bold break-words">{trip.place}</span>
          <span className={`shrink-0 text-[15px] ${dashed ? "font-semibold text-brand" : "text-muted"}`}>{dashed ? "Add dates" : tripDates(trip)}</span>
        </Link>
      ))}
    </section>
  );
}

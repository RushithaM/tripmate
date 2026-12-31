"use client";

import type { Trip } from "@tripmate/shared";
import Link from "next/link";
import { Guard } from "@/components/guard";
import { Button, buttonStyles, CoverImage, ErrorNote, Loading } from "@/components/ui";
import { useTrips } from "@/lib/api";
import { countdown, today, tripDates } from "@/lib/dates";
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
  if (!trips && !error) return <Loading />;

  const now = today();
  const all = trips ?? [];
  const [next, ...later] = all.filter((t) => t.endDate && t.endDate >= now);
  const ideas = all.filter((t) => !t.endDate);
  const past = all.filter((t) => t.endDate && t.endDate < now).reverse();

  return (
    <div className="flex flex-col gap-7 px-5 pt-8 pb-10">
      <header className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-tight">My trips</h1>
        <Link href="/trips/new" className={buttonStyles.solid}>
          Add trip
        </Link>
      </header>

      {error && !trips && <ErrorNote error={error} onRetry={() => refetch()} />}

      {trips?.length === 0 && (
        <section className="overflow-hidden rounded-3xl border border-line">
          <CoverImage cover="beach" className="h-44" />
          <div className="flex flex-col gap-1.5 p-5">
            <h2 className="text-xl font-bold">Where to first?</h2>
            <p className="text-muted">Add a trip with dates, or save a place as an idea for later.</p>
          </div>
        </section>
      )}

      {next && (
        <section aria-label="Upcoming trips" className="flex flex-col gap-3">
          <Link href={`/trips/${next.id}`} className="overflow-hidden rounded-3xl border border-line hover:border-edge">
            <CoverImage cover={next.cover} className="h-52" />
            <div className="flex flex-col gap-1.5 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="min-w-0 text-[22px] font-bold break-words">{next.place}</h2>
                <span className="shrink-0 text-sm font-semibold text-brand">{countdown(next, now)}</span>
              </div>
              <p className="text-sm text-muted">{tripDates(next)}</p>
            </div>
          </Link>
          {later.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {later.map((trip) => (
                <SmallCard key={trip.id} trip={trip} />
              ))}
            </div>
          )}
        </section>
      )}

      <TripList title="Ideas, no dates yet" trips={ideas} dashed />
      <TripList title="Past trips" trips={past} />

      <Button look="outline" onClick={signOut}>
        Log out
      </Button>
    </div>
  );
}

function SmallCard({ trip }: { trip: Trip }) {
  return (
    <Link href={`/trips/${trip.id}`} className="overflow-hidden rounded-2xl border border-line hover:border-edge">
      <CoverImage cover={trip.cover} className="h-24" />
      <div className="flex flex-col gap-1 p-3">
        <h3 className="font-bold break-words">{trip.place}</h3>
        <p className="text-[13px] text-muted">{tripDates(trip)}</p>
      </div>
    </Link>
  );
}

function TripList({ title, trips, dashed = false }: { title: string; trips: Trip[]; dashed?: boolean }) {
  if (trips.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {trips.map((trip) => (
        <Link
          key={trip.id}
          href={`/trips/${trip.id}`}
          className={`flex min-h-14 items-center justify-between gap-4 rounded-2xl border px-4 py-3 hover:border-ink ${dashed ? "border-dashed border-edge" : "border-line"}`}
        >
          <span className="min-w-0 font-semibold break-words">{trip.place}</span>
          <span className="shrink-0 text-sm text-muted">{dashed ? "Add dates" : tripDates(trip)}</span>
        </Link>
      ))}
    </section>
  );
}

"use client";

import { dateOfDay, dayCount, type Photo, type Stop, type TripDetail } from "@tripmate/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Guard } from "@/components/guard";
import { artOfPlace, PhotoCredits, photoOfPlace, Picture } from "@/components/picture";
import { StopForm } from "@/components/stop-form";
import { TripHeader } from "@/components/trip-header";
import { BackLink, buttonStyles, ErrorNote, Heading, Icon, icons, Loading } from "@/components/ui";
import { useFindPhotos, useStops, useTrip } from "@/lib/api";
import { clock, currentDay, dayNumber, longDay, weekday } from "@/lib/dates";

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Guard>
      <Trip id={id} />
    </Guard>
  );
}

function Trip({ id }: { id: string }) {
  const { data: trip, error, refetch } = useTrip(id);
  useFindPhotos(useMemo(() => trip && [trip], [trip]));
  if (!trip) {
    if (!error) return <Loading />;
    return (
      <div className="flex flex-col gap-4 px-5 pt-6">
        <BackLink href="/" label="Back to my trips" />
        <ErrorNote error={error} onRetry={() => refetch()} />
      </div>
    );
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <TripHeader trip={trip} tab="plan" />
      {trip.startDate ? (
        <Plan trip={trip} startDate={trip.startDate} />
      ) : (
        <section className="flex flex-col items-start gap-3 px-5 pt-6">
          <Heading>Still an idea</Heading>
          <p className="text-muted">Add dates when you know them, then plan it day by day.</p>
          <Link href={`/trips/${id}/edit`} className={buttonStyles.main}>
            Add dates
          </Link>
        </section>
      )}
      <div className="mt-auto px-5 pt-6 pb-6">
        <PhotoCredits items={[{ name: trip.place, photo: trip.photo }, ...trip.stops.map((s) => ({ name: s.name, photo: photoOfPlace(s, trip.photo) }))]} />
      </div>
    </div>
  );
}

/** Which form is open: a new place on a day, or the place being edited. */
type Open = { day: number } | { stopId: string } | null;

function Plan({ trip, startDate }: { trip: TripDetail; startDate: string }) {
  const { add, update, remove } = useStops(trip.id);
  const dates = Array.from({ length: dayCount(trip) }, (_, i) => dateOfDay(startDate, i + 1));
  const [today] = useState(() => currentDay(trip));
  const [open, setOpen] = useState<Open>(null);
  const days = useRef<(HTMLElement | null)[]>([]);
  const goTo = (day: number) => days.current[day - 1]?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  useEffect(() => {
    // Braces matter: newer Chrome returns a promise here, and React would treat it as a cleanup function.
    if (today > 1) days.current[today - 1]?.scrollIntoView({ block: "start" });
  }, [today]);

  const show = (form: Open) => {
    add.reset();
    update.reset();
    remove.reset();
    setOpen(form);
  };
  const dayLabels = dates.map((date) => `${weekday(date)} ${dayNumber(date)}`);

  return (
    <section aria-label="Plan">
      {dates.length > 1 && (
        <div className="sticky top-0 z-10 flex gap-2 overflow-x-auto bg-ground px-5 py-3">
          {dates.map((date, i) => (
            <button
              key={date}
              type="button"
              aria-label={`Go to ${longDay(date)}`}
              onClick={() => goTo(i + 1)}
              className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-full bg-white px-4 text-sm font-semibold shadow-card hover:bg-mint"
            >
              {dayLabels[i]}
            </button>
          ))}
        </div>
      )}
      {open === null && update.error && (
        <div className="px-5 pt-2">
          <ErrorNote error={update.error} />
        </div>
      )}
      <div className="flex flex-col gap-8 px-5 pt-3">
        {dates.map((date, i) => {
          const day = i + 1;
          const stops = trip.stops.filter((stop) => stop.day === day);
          const adding = open !== null && "day" in open && open.day === day;
          return (
            <section
              key={date}
              ref={(element) => {
                days.current[i] = element;
              }}
              aria-label={longDay(date)}
              className="flex scroll-mt-20 flex-col gap-3.5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <Heading>
                  Day {day} <span className="font-medium text-muted">{longDay(date)}</span>
                </Heading>
              </div>
              {stops.length > 0 && (
                <ol className="flex flex-col">
                  {stops.map((stop) => (
                    <li key={stop.id} className="group relative pb-3.5 pl-7">
                      <span aria-hidden="true" className="absolute top-2 -bottom-2 left-[7px] w-0.5 bg-line group-last:hidden" />
                      <span aria-hidden="true" className={`absolute top-1.5 left-0 size-4 rounded-full border-2 border-brand ${stop.visited ? "bg-brand" : "bg-ground"}`} />
                      {open !== null && "stopId" in open && open.stopId === stop.id ? (
                        <StopForm
                          tripId={trip.id}
                          stop={stop}
                          day={day}
                          dayLabels={dayLabels}
                          busy={update.isPending || remove.isPending}
                          error={update.error ?? remove.error}
                          onCancel={() => show(null)}
                          onSubmit={(patch) => update.mutateAsync({ id: stop.id, patch }).then(() => setOpen(null), () => {})}
                          onDelete={() => remove.mutate(stop.id, { onSuccess: () => setOpen(null) })}
                        />
                      ) : (
                        <StopCard
                          stop={stop}
                          place={trip.place}
                          tripPhoto={trip.photo}
                          onEdit={() => show({ stopId: stop.id })}
                          onVisited={() => update.mutate({ id: stop.id, patch: { visited: !stop.visited } })}
                        />
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {adding ? (
                <StopForm
                  tripId={trip.id}
                  day={day}
                  dayLabels={dayLabels}
                  busy={add.isPending}
                  error={add.error}
                  onCancel={() => show(null)}
                  onSubmit={(input) => add.mutate(input, { onSuccess: () => setOpen(null) })}
                />
              ) : (
                <button
                  type="button"
                  aria-label={`Add a place on ${longDay(date)}`}
                  onClick={() => show({ day })}
                  className="flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-dashed border-edge text-[15px] font-semibold text-brand hover:border-brand hover:bg-mint"
                >
                  <Icon path={icons.plus} size={18} weight={2.5} />
                  Add a place
                </button>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

function StopCard({ stop, place, tripPhoto, onEdit, onVisited }: { stop: Stop; place: string; tripPhoto: Photo | null; onEdit: () => void; onVisited: () => void }) {
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.name}, ${place}`)}`;
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="flex gap-3.5 p-2.5 pb-1.5">
        <Picture photo={photoOfPlace(stop, tripPhoto)} art={artOfPlace(stop.name)} small className="size-19 rounded-xl" />
        <div className="min-w-0 flex-1 pt-1">
          <h3 className="text-base leading-snug font-bold break-words">{stop.name}</h3>
          <p className="mt-0.5 text-sm text-muted">{stop.time ? clock(stop.time) : "Any time"}</p>
        </div>
        <button type="button" aria-label={`Edit ${stop.name}`} onClick={onEdit} className="-mt-1 -mr-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-soft">
          <Icon path={icons.pencil} size={18} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
        <a
          href={map}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open map for ${stop.name}`}
          className="flex min-h-11 items-center gap-1.5 px-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
        >
          <Icon path={icons.pin} size={18} />
          Open map
        </a>
        <button
          type="button"
          aria-pressed={stop.visited}
          aria-label={`${stop.visited ? "Visited" : "Mark visited"}: ${stop.name}`}
          onClick={onVisited}
          className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-brand px-4 text-sm font-semibold ${stop.visited ? "bg-brand text-white" : "bg-white text-brand hover:bg-mint"}`}
        >
          {stop.visited && <Icon path={icons.check} size={16} weight={3} />}
          {stop.visited ? "Visited" : "Mark visited"}
        </button>
      </div>
    </article>
  );
}

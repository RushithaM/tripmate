"use client";

import { dateOfDay, dayCount, type Stop, type TripDetail } from "@tripmate/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Guard } from "@/components/guard";
import { StopForm } from "@/components/stop-form";
import { BackLink, Button, buttonStyles, CoverImage, ErrorNote, Icon, icons, Loading } from "@/components/ui";
import { useStops, useTrip } from "@/lib/api";
import { clock, currentDay, dayNumber, longDay, tripDates, weekday } from "@/lib/dates";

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
  if (!trip) {
    if (!error) return <Loading />;
    return (
      <div className="flex flex-col gap-4 px-5 pt-6">
        <BackLink href="/" label="Back to my trips" />
        <ErrorNote error={error} onRetry={() => refetch()} />
      </div>
    );
  }
  const round = "flex size-12 items-center justify-center rounded-full bg-white hover:bg-soft";
  return (
    <div className="pb-10">
      <header className="relative">
        <CoverImage cover={trip.cover} className="h-56" />
        <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+1rem)] flex justify-between">
          <Link href="/" aria-label="Back to my trips" className={round}>
            <Icon path={icons.back} />
          </Link>
          <Link href={`/trips/${id}/edit`} aria-label="Edit trip" className={round}>
            <Icon path={icons.pencil} />
          </Link>
        </div>
        <div className="absolute bottom-3.5 left-4 max-w-[calc(100%-2rem)] rounded-2xl bg-white px-3.5 py-2.5">
          <h1 className="text-[22px] leading-tight font-bold break-words">{trip.place}</h1>
          <p className="mt-0.5 text-sm text-muted">{tripDates(trip)}</p>
        </div>
      </header>
      {trip.startDate ? (
        <Plan trip={trip} startDate={trip.startDate} />
      ) : (
        <section className="flex flex-col items-start gap-3 px-5 pt-6">
          <h2 className="text-xl font-bold">Still an idea</h2>
          <p className="text-muted">Add dates when you know them, then plan it day by day.</p>
          <Link href={`/trips/${id}/edit`} className={buttonStyles.solid}>
            Add dates
          </Link>
        </section>
      )}
    </div>
  );
}

function Plan({ trip, startDate }: { trip: TripDetail; startDate: string }) {
  const { add, update, remove } = useStops(trip.id);
  const dates = Array.from({ length: dayCount(trip) }, (_, i) => dateOfDay(startDate, i + 1));
  const [picked, setPicked] = useState(() => currentDay(trip));
  const day = Math.min(picked, dates.length); // the trip may have been shortened
  // Which form is open: a new place, or the id of the place being edited.
  const [open, setOpen] = useState<"new" | string | null>(null);
  const selected = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Braces matter: newer Chrome returns a promise here, and React would treat it as a cleanup function.
    selected.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);

  const show = (form: "new" | string | null) => {
    add.reset();
    update.reset();
    remove.reset();
    setOpen(form);
  };
  const dayLabels = dates.map((date) => `${weekday(date)} ${dayNumber(date)}`);
  const stops = trip.stops.filter((stop) => stop.day === day);
  const closeOn = (newDay: number) => () => {
    setOpen(null);
    setPicked(newDay);
  };

  return (
    <section aria-label="Plan" className="flex flex-col gap-3 pt-4">
      <div className="flex gap-2 overflow-x-auto px-5 py-1">
        {dates.map((date, i) => {
          const on = i + 1 === day;
          return (
            <button
              key={date}
              ref={on ? selected : undefined}
              type="button"
              aria-pressed={on}
              aria-label={longDay(date)}
              onClick={() => {
                show(null);
                setPicked(i + 1);
              }}
              className={`flex min-h-13 min-w-14 flex-1 flex-col items-center justify-center rounded-2xl ${on ? "bg-ink text-white" : "bg-soft"}`}
            >
              <span className="text-[13px]">{weekday(date)}</span>
              <span className="font-bold">{dayNumber(date)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 px-5">
        <h2 className="text-lg font-bold">{longDay(dates[day - 1]!)}</h2>
        {open === null && <ErrorNote error={update.error} />}
        {stops.length === 0 && open !== "new" && <p className="text-muted">Nothing planned for this day yet.</p>}
        {stops.map((stop) =>
          open === stop.id ? (
            <StopForm
              key={stop.id}
              stop={stop}
              day={day}
              dayLabels={dayLabels}
              busy={update.isPending || remove.isPending}
              error={update.error ?? remove.error}
              onCancel={() => show(null)}
              onSubmit={(patch) => update.mutateAsync({ id: stop.id, patch }).then(closeOn(patch.day), () => {})}
              onDelete={() => remove.mutate(stop.id, { onSuccess: closeOn(day) })}
            />
          ) : (
            <StopCard
              key={stop.id}
              stop={stop}
              place={trip.place}
              onEdit={() => show(stop.id)}
              onVisited={() => update.mutate({ id: stop.id, patch: { visited: !stop.visited } })}
            />
          ),
        )}
        {open === "new" ? (
          <StopForm
            day={day}
            dayLabels={dayLabels}
            busy={add.isPending}
            error={add.error}
            onCancel={() => show(null)}
            onSubmit={(input) => add.mutate(input, { onSuccess: closeOn(input.day) })}
          />
        ) : (
          <Button look="outline" onClick={() => show("new")}>
            Add a place
          </Button>
        )}
      </div>
    </section>
  );
}

function StopCard({ stop, place, onEdit, onVisited }: { stop: Stop; place: string; onEdit: () => void; onVisited: () => void }) {
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.name}, ${place}`)}`;
  return (
    <article className="flex flex-col gap-1 rounded-2xl border border-line p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-muted">{stop.time ? clock(stop.time) : "Any time"}</p>
          <h3 className="text-[17px] font-bold break-words">{stop.name}</h3>
        </div>
        <button type="button" aria-label={`Edit ${stop.name}`} onClick={onEdit} className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-soft">
          <Icon path={icons.pencil} size={18} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <a href={map} target="_blank" rel="noreferrer" aria-label={`Open map for ${stop.name}`} className="flex min-h-11 items-center text-sm font-semibold text-brand hover:text-brand-dark">
          Open map
        </a>
        <button
          type="button"
          aria-pressed={stop.visited}
          aria-label={`${stop.visited ? "Visited" : "Mark visited"}: ${stop.name}`}
          onClick={onVisited}
          className={`min-h-11 rounded-full border px-3.5 text-sm font-semibold ${stop.visited ? "border-brand bg-brand text-white" : "border-edge bg-white hover:bg-soft"}`}
        >
          {stop.visited ? "Visited" : "Mark visited"}
        </button>
      </div>
    </article>
  );
}

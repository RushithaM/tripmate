"use client";

import { dateOfDay, dayCount, type Stop, type TripDetail } from "@tripmate/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Guard } from "@/components/guard";
import { StopForm } from "@/components/stop-form";
import { artOfCover, artOfPlace, PhotoCredits, Picture } from "@/components/picture";
import { BackLink, Button, buttonStyles, ErrorNote, Heading, Icon, icons, Loading } from "@/components/ui";
import { useFindPhotos, useStops, useTrip } from "@/lib/api";
import { clock, countdown, currentDay, dayNumber, longDay, tripDates, weekday } from "@/lib/dates";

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
  const round = "flex size-12 items-center justify-center rounded-full bg-white hover:bg-soft";
  const away = countdown(trip);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative">
        <Picture photo={trip.photo} art={artOfCover(trip.cover)} className="h-72.5 w-full object-[50%_45%]" />
        <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+1.25rem)] flex justify-between">
          <Link href="/" aria-label="Back to my trips" className={round}>
            <Icon path={icons.back} />
          </Link>
          <Link href={`/trips/${id}/edit`} aria-label="Edit trip" className={round}>
            <Icon path={icons.pencil} />
          </Link>
        </div>
      </header>
      <div className="relative -mt-8 flex flex-1 flex-col gap-4 rounded-t-[32px] bg-ground px-4 pt-6 pb-8">
        <div className="flex items-end justify-between gap-3 px-1">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className={`display leading-[.95] break-words ${trip.place.length > 11 ? "text-[34px]" : "text-[46px]"}`}>{trip.place}</h1>
            <p className="text-muted">{tripDates(trip)}</p>
          </div>
          {away && <p className="shrink-0 rounded-full bg-sun px-3.5 py-2 text-[15px] font-bold">{away}</p>}
        </div>
        <Link href={`/trips/${id}/people`} className="flex min-h-13 items-center gap-2.5 rounded-[20px] bg-white px-4 font-bold hover:bg-soft">
          <span className="text-brand">
            <Icon path={icons.people} />
          </span>
          <span className="flex-1">{trip.going > 1 ? `${trip.going} going` : "Invite friends"}</span>
          {trip.asking > 0 && <span className="rounded-full bg-sun px-3 py-1 text-sm">{trip.asking} asking to join</span>}
          <span className="text-muted">
            <Icon path={icons.next} size={18} />
          </span>
        </Link>
        {trip.startDate ? (
          <Plan trip={trip} startDate={trip.startDate} />
        ) : (
          <section className="flex flex-col items-start gap-3 px-1 pt-2">
            <Heading>Still an idea</Heading>
            <p className="text-muted">Add dates when you know them, then plan it day by day.</p>
            <Link href={`/trips/${id}/edit`} className={buttonStyles.main}>
              Add dates
            </Link>
          </section>
        )}
        <PhotoCredits items={[{ name: trip.place, photo: trip.photo }, ...trip.stops]} />
      </div>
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
    <section aria-label="Plan" className="flex flex-col gap-3.5">
      <div className="flex -mx-4 gap-2 overflow-x-auto px-4 py-1">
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
              className={`flex min-h-16 min-w-16 flex-1 cursor-pointer flex-col items-center justify-center gap-px rounded-[20px] ${on ? "bg-brand text-white" : "bg-soft hover:bg-line"}`}
            >
              <span className="text-sm font-medium">{weekday(date)}</span>
              <span className={`display text-[23px] leading-[1.05] ${on ? "text-sun" : ""}`}>{dayNumber(date)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3.5">
        <div className="flex items-baseline justify-between gap-3 px-1 pt-1">
          <Heading>{longDay(dates[day - 1]!)}</Heading>
          {stops.length > 0 && (
            <p className="shrink-0 text-[15px] text-muted">
              {stops.filter((s) => s.visited).length} of {stops.length} visited
            </p>
          )}
        </div>
        {open === null && <ErrorNote error={update.error} />}
        {stops.length === 0 && open !== "new" && <p className="px-1 text-muted">Nothing planned for this day yet.</p>}
        {stops.map((stop) =>
          open === stop.id ? (
            <StopForm
              tripId={trip.id}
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
              tripId={trip.id}
            day={day}
            dayLabels={dayLabels}
            busy={add.isPending}
            error={add.error}
            onCancel={() => show(null)}
            onSubmit={(input) => add.mutate(input, { onSuccess: closeOn(input.day) })}
          />
        ) : (
          <Button onClick={() => show("new")}>
            <Icon path={icons.plus} size={19} weight={2.6} />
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
    <article className="flex gap-3.5 rounded-3xl bg-white p-2.5">
      <Picture photo={stop.photo} art={artOfPlace(stop.name)} small className="min-h-31 w-23 shrink-0 self-stretch rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between">
          <div className="min-w-0 pt-1">
            <p className="text-[15px] font-semibold text-brand">{stop.time ? clock(stop.time) : "Any time"}</p>
            <h3 className="mt-0.5 text-lg leading-tight font-bold break-words">{stop.name}</h3>
          </div>
          <button type="button" aria-label={`Edit ${stop.name}`} onClick={onEdit} className="-mt-1 -mr-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-soft">
            <Icon path={icons.pencil} size={18} />
          </button>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          <a href={map} target="_blank" rel="noreferrer" aria-label={`Open map for ${stop.name}`} className="flex min-h-11 items-center text-[15px] font-bold text-brand hover:text-brand-dark">
            Open map
          </a>
          <button
            type="button"
            aria-pressed={stop.visited}
            aria-label={`${stop.visited ? "Visited" : "Mark visited"}: ${stop.name}`}
            onClick={onVisited}
            className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-brand px-3.5 text-sm font-bold ${stop.visited ? "bg-brand text-white" : "bg-white text-brand hover:bg-soft"}`}
          >
            {stop.visited && <Icon path={icons.check} size={16} weight={3} />}
            {stop.visited ? "Visited" : "Mark visited"}
          </button>
        </div>
      </div>
    </article>
  );
}

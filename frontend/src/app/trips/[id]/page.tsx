"use client";

import { dateOfDay, dayCount, type Stop, type TripDetail } from "@tripmate/shared";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TripBar } from "@/components/bottom-bar";
import { artOfCover, artOfPlace, EditPhoto, mapOfDay, mapOfPlace, photoOfPlace, Picture } from "@/components/picture";
import { StopForm } from "@/components/stop-form";
import { Timeline } from "@/components/timeline";
import { TripPage } from "@/components/trip-page";
import { Back, Button, buttonStyles, Columns, ErrorNote, Fact, Headline, Heading, Icon, icons, pageStyles, roundStyles, screenStyles, Strip, Sureness } from "@/components/ui";
import { useFindPhotos, useStops, useTasks } from "@/lib/api";
import { capital, countdown, currentDay, dayNumber, dueText, fullWeekday, longDay, shortTripDates, weekday } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function PlanPage() {
  return <TripPage>{(trip) => <Plan trip={trip} />}</TripPage>;
}

function Plan({ trip }: { trip: TripDetail }) {
  useFindPhotos(useMemo(() => [trip], [trip]));
  const view = useView();
  const { add, update, remove } = useStops(trip.id);
  const [picked, setDay] = useState(() => currentDay(trip));
  const dates = trip.startDate ? Array.from({ length: dayCount(trip) }, (_, i) => dateOfDay(trip.startDate!, i + 1)) : [];
  const day = Math.min(picked, Math.max(1, dates.length)); // the trip may have got shorter
  const dayLabels = dates.map((date) => `${weekday(date)} ${dayNumber(date)}`);

  const show = (key: string, value?: string) => {
    for (const action of [add, update, remove]) action.reset();
    view.open(key, value);
  };
  const editing = trip.stops.find((s) => s.id === view.get("place"));
  if (editing) {
    return (
      <EditPlace
        trip={trip}
        stop={editing}
        dayLabels={dayLabels}
        date={dates[editing.day - 1]}
        actions={{ update, remove }}
        onBack={() => view.close()}
        onSaved={(day) => {
          setDay(day);
          view.close();
        }}
      />
    );
  }
  if (view.get("add") && dates.length > 0) {
    return (
      <div className={`${screenStyles} pb-8`}>
        <Back to={() => view.close()} label="Back to the plan" />
        <Headline icon={icons.calendar} label={`Day ${day}, ${longDay(dates[day - 1]!)}`}>
          Where are you <em>stopping</em>?
        </Headline>
        <StopForm
          day={day}
          dayLabels={dayLabels}
          busy={add.isPending}
          error={add.error}
          onSubmit={(input) =>
            add.mutate(input, {
              onSuccess: () => {
                setDay(input.day);
                view.close();
              },
            })
          }
        />
        <Button look="text" onClick={() => view.close()}>
          Cancel
        </Button>
      </div>
    );
  }

  const count = trip.stops.length;
  const stops = trip.stops.filter((s) => s.day === day);
  return (
    <div className={`${pageStyles} pb-32`}>
      <div className="flex justify-between lg:hidden">
        <Back to="/" label="Back to my trips" />
        <Link href={`/trips/${trip.id}/edit`} aria-label="Edit trip" className={roundStyles.light}>
          <Icon path={icons.pencil} size={20} />
        </Link>
      </div>
      <div className="flex flex-col gap-2.5">
        <Headline
          big
          icon={trip.startDate ? icons.clock : icons.bulb}
          label={trip.startDate ? countdown(trip) || "This trip is over" : "Still an idea"}
          action={
            <>
              <Link href={`/trips/${trip.id}/edit`} className={buttonStyles.outline}>
                <Icon path={icons.pencil} size={19} />
                Edit trip
              </Link>
              {stops.length > 0 && (
                <Button icon={icons.plus} onClick={() => show("add")}>
                  Add a place
                </Button>
              )}
            </>
          }
        >
          {dates.length === 0 ? "One day in " : dates.length === 1 ? "A day in " : `${dates.length} days in `}
          <em>{trip.place}</em>
        </Headline>
        <div className="flex flex-wrap gap-x-4.5 gap-y-1.5">
          <Fact icon={icons.calendar}>{trip.startDate ? shortTripDates(trip) : "No dates yet"}</Fact>
          {count > 0 && <Fact icon={icons.pin}>{count === 1 ? "1 place" : `${count} places`}</Fact>}
        </div>
      </div>
      <Columns
        top={
          <div className="relative">
            <Picture photo={trip.photo} art={artOfCover(trip.cover)} first className="leaf h-59 w-full" />
            <Link href={`/trips/${trip.id}/people`} className="absolute bottom-0 left-0 flex h-11.5 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold shadow-card hover:bg-soft">
              <span className="text-label">
                <Icon path={icons.people} size={19} />
              </span>
              {trip.going === 1 ? "Invite friends" : `${trip.going} going`}
              {trip.asking > 0 && <span className="text-label">, {trip.asking} asking</span>}
              <Icon path={icons.next} size={15} weight={2} />
            </Link>
          </div>
        }
        bottom={<NextTask tripId={trip.id} />}
      >

      {dates.length === 0 ? (
        <section className="flex flex-col gap-4">
          <p className="text-[15px] text-muted">Add dates when you know them, then plan it day by day.</p>
          <Link href={`/trips/${trip.id}/edit`} className={buttonStyles.main}>
            Add dates
          </Link>
        </section>
      ) : (
        <>
          {dates.length > 1 && <Days dates={dates} day={day} onPick={setDay} />}
          <section aria-label={longDay(dates[day - 1]!)} className="flex flex-col gap-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <Heading>
                Day {day}, {fullWeekday(dates[day - 1]!)}
              </Heading>
              {stops.length > 0 && (
                <a
                  href={mapOfDay(stops.map((s) => s.name), trip.place)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-soft"
                >
                  <Icon path={icons.map} size={17} />
                  View map
                </a>
              )}
            </div>
            {stops.length === 0 && (
              <>
                <p className="text-[15px] text-muted">Nothing planned for this day yet.</p>
                <Button look="outline" icon={icons.plus} onClick={() => show("add")}>
                  Add a place
                </Button>
              </>
            )}
            <Timeline
              stops={stops}
              tripPhoto={trip.photo}
              end={icons.next}
              wrap={(stop, content, className) => (
                <button type="button" aria-label={`Open ${stop.name}`} onClick={() => show("place", stop.id)} className={className}>
                  {content}
                </button>
              )}
            />
          </section>
        </>
      )}
      </Columns>
      <TripBar trip={trip} current="plan" plus={dates.length > 0 ? { label: "Add a place", onClick: () => show("add") } : { label: "Add dates", href: `/trips/${trip.id}/edit` }} />
    </div>
  );
}

function Days({ dates, day, onPick }: { dates: string[]; day: number; onPick: (day: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Brings the chosen day into the row, without moving the page.
    const button = row.current?.children[day - 1] as HTMLElement | undefined;
    if (button) row.current!.scrollLeft = button.offsetLeft - row.current!.clientWidth / 2 + button.clientWidth / 2;
  }, [day]);
  return (
    <div ref={row} role="group" aria-label="Days" className="relative -mx-5 flex gap-2.5 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      {dates.map((date, i) => (
        <button
          key={date}
          type="button"
          aria-pressed={i + 1 === day}
          aria-label={longDay(date)}
          onClick={() => onPick(i + 1)}
          className={`flex h-15.5 min-w-17 flex-1 cursor-pointer lg:flex-none flex-col items-center justify-center rounded-[22px] border ${i + 1 === day ? "border-night bg-night text-white" : "border-line bg-white hover:bg-soft"}`}
        >
          <span className={`text-xs ${i + 1 === day ? "text-glow" : "text-muted"}`}>{weekday(date)}</span>
          <span className="text-lg leading-[1.2] font-semibold">{dayNumber(date)}</span>
        </button>
      ))}
    </div>
  );
}

/** The next thing on the to-do list, whoever does it. */
function NextTask({ tripId }: { tripId: string }) {
  const task = useTasks(tripId).data?.find((t) => !t.done);
  if (!task) return null;
  const note = [task.memberName, task.dueDate && dueText(task.dueDate)].filter(Boolean).join(", ") || "On your to-do list";
  return <Strip icon={icons.list} href={`/trips/${tripId}/todo`} title={task.name} note={capital(note)} />;
}

function EditPlace({
  trip,
  stop,
  dayLabels,
  date,
  actions: { update, remove },
  onBack,
  onSaved,
}: {
  trip: TripDetail;
  stop: Stop;
  dayLabels: string[];
  date: string | undefined;
  actions: Pick<ReturnType<typeof useStops>, "update" | "remove">;
  onBack: () => void;
  onSaved: (day: number) => void;
}) {
  const [removing, setRemoving] = useState(false);
  const shown = photoOfPlace(stop, trip.photo);
  return (
    <div className={`${screenStyles} pb-8`}>
      <Back to={onBack} label="Back to the plan" />
      <EditPhoto tripId={trip.id} stopId={stop.id} name={stop.name} photo={stop.photo} shown={shown} art={artOfPlace(stop.name)} className="h-55 lg:h-72" />
      <Headline icon={icons.calendar} label={date && `Day ${stop.day}, ${longDay(date)}`}>
        {stop.name}
      </Headline>
      <div className="grid grid-cols-2 gap-2.5">
        <a href={mapOfPlace(stop.name, trip.place)} target="_blank" rel="noreferrer" className={buttonStyles.outline}>
          <Icon path={icons.map} size={19} />
          Open map
        </a>
        <Button look={stop.visited ? "outline" : "dark"} icon={icons.check} aria-pressed={stop.visited} onClick={() => update.mutate({ id: stop.id, patch: { visited: !stop.visited } })}>
          {stop.visited ? "Visited" : "Mark visited"}
        </Button>
      </div>
      <StopForm
        stop={stop}
        day={stop.day}
        dayLabels={dayLabels}
        busy={update.isPending}
        error={update.error}
        onSubmit={(patch) => update.mutateAsync({ id: stop.id, patch }).then(() => onSaved(patch.day), () => {})}
      />
      {removing ? (
        <Sureness question={`Remove ${stop.name} from the plan?`} error={remove.error} yes="Remove" busy={remove.isPending} onYes={() => remove.mutate(stop.id, { onSuccess: onBack })} onNo={() => setRemoving(false)} />
      ) : (
        <Button look="dangerText" onClick={() => setRemoving(true)}>
          Remove from plan
        </Button>
      )}
    </div>
  );
}

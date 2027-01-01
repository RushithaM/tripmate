"use client";

import { dateOfDay, dayCount, type Stop, type TripDetail } from "@tripmate/shared";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { artOfCover, artOfPlace, EditPhoto, mapOfDay, mapOfPlace, photoOfPlace, Picture } from "@/components/picture";
import { PhoneTop, TripBar } from "@/components/shell";
import { StopForm } from "@/components/stop-form";
import { Timeline } from "@/components/timeline";
import { TripPage } from "@/components/trip-page";
import { Button, buttonStyles, cardStyles, Fact, Faces, FormScreen, Headline, Heading, Icon, icons, linkStyles, Pinned, screenStyles, Strip, SubTop, Sureness } from "@/components/ui";
import { useFindPhotos, useMe, useStops, useTasks } from "@/lib/api";
import { currentDay, dayNumber, dueText, fullDay, longDay, monthOf, pillDates, tripDates, weekday } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function PlanPage() {
  return <TripPage>{(trip) => <Plan trip={trip} />}</TripPage>;
}

function Plan({ trip }: { trip: TripDetail }) {
  useFindPhotos(useMemo(() => [trip], [trip]));
  const view = useView();
  const you = useMe().me.data?.name ?? "You";
  const { add, update, remove } = useStops(trip.id);
  const [picked, setDay] = useState(() => currentDay(trip));
  const dates = trip.startDate ? Array.from({ length: dayCount(trip) }, (_, i) => dateOfDay(trip.startDate!, i + 1)) : [];
  const day = Math.min(picked, Math.max(1, dates.length)); // the trip may have got shorter
  const dayLabels = dates.map((date) => `${weekday(date)} ${dayNumber(date)} ${monthOf(date)}`);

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
      <FormScreen to={() => view.close()} back="Back to the plan" title="Add place">
        <StopForm
          place={trip.place}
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
      </FormScreen>
    );
  }

  const stops = trip.stops.filter((s) => s.day === day);
  const names = [you, ...(trip.friends ?? [])];
  const map = (
    <a href={mapOfDay(stops, trip.place)} target="_blank" rel="noreferrer" className={buttonStyles.soft}>
      <Icon path={icons.pin} size={20} />
      View map
    </a>
  );
  return (
    <div className="flex min-h-dvh flex-col pb-(--bar) lg:min-h-0 lg:max-w-[1240px] lg:gap-6 lg:px-9 lg:pt-5 lg:pb-12">
      <section className="relative isolate flex h-68 flex-col px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-12 text-white lg:h-44 lg:overflow-hidden lg:rounded-2xl lg:p-8">
        <Picture photo={trip.photo} art={artOfCover(trip.cover)} wide first className="absolute! inset-0 -z-10" />
        <div className="scrim lg:scrim-side absolute inset-0 -z-10" />
        <PhoneTop over back />
        <div className="mt-auto flex items-end justify-between gap-4 lg:my-auto lg:items-center">
          <div className="min-w-0">
            {trip.name && <p className="truncate font-semibold">{trip.name}</p>}
            <h1 className="line-clamp-2 text-[32px] leading-tight font-bold tracking-[-0.02em] break-words lg:text-4xl">{trip.place}</h1>
            <div className="mt-1 font-medium">
              <Fact icon={icons.calendar}>{trip.startDate ? tripDates(trip) : "No dates yet"}</Fact>
            </div>
          </div>
          <Link href={`/trips/${trip.id}/people`} replace aria-label={`${trip.going} going. See people`} className="rounded-full">
            <Faces names={names} size="size-9 text-sm lg:size-10 lg:text-base" />
          </Link>
        </div>
      </section>
      <div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-[28px] bg-ground px-5 pt-6 lg:m-0 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-6 lg:rounded-none lg:p-0 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
          <div className="flex items-center justify-between lg:hidden">
            <Heading>Trip plan</Heading>
            <Link href={`/trips/${trip.id}/edit`} className={linkStyles}>
              <Icon path={icons.pencil} size={17} />
              Edit trip
            </Link>
          </div>
          {dates.length === 0 ? (
            <section className="flex flex-col items-start gap-4">
              <p className="text-[15px] text-muted">Add dates when you know them, then plan it day by day.</p>
              <Link href={`/trips/${trip.id}/edit`} className={`${buttonStyles.main} max-lg:w-full`}>
                Add dates
              </Link>
            </section>
          ) : (
            <>
              {dates.length > 1 && <Days dates={dates} day={day} onPick={setDay} />}
              <section aria-label={longDay(dates[day - 1]!)} className="flex flex-col gap-3.5">
                <h2 className="text-[17px] font-bold lg:text-lg">
                  <span className="max-lg:hidden">Itinerary — </span>
                  {fullDay(dates[day - 1]!)}
                </h2>
                {stops.length === 0 && <p className={`p-4.5 text-[15px] text-muted ${cardStyles}`}>Nothing planned for this day yet.</p>}
                {stops.length > 0 && (
                  <Timeline
                    stops={stops}
                    end={icons.next}
                    wrap={(stop, content, className) => (
                      <button type="button" aria-label={`Open ${stop.name}`} onClick={() => show("place", stop.id)} className={className}>
                        {content}
                      </button>
                    )}
                  />
                )}
              </section>
            </>
          )}
          <div className="lg:hidden">
            <NextTask tripId={trip.id} />
          </div>
          {dates.length > 0 && (
            <Pinned bar>
              <div className="grid grid-cols-2 gap-2.5">
                {map}
                <Button icon={icons.plus} onClick={() => show("add")}>
                  Add place
                </Button>
              </div>
            </Pinned>
          )}
        </div>
        <Overview trip={trip} />
      </div>
      <TripBar trip={trip} />
    </div>
  );
}

/** The trip in short, beside the plan on computers. */
function Overview({ trip }: { trip: TripDetail }) {
  const days = dayCount(trip);
  // A second picture of the trip, if one of its places has its own.
  const place = trip.stops.find((s) => s.photo && s.photo.url !== trip.photo?.url);
  return (
    <aside aria-label="Trip overview" className={`flex flex-col p-5 max-lg:hidden ${cardStyles}`}>
      <div className="flex items-center justify-between">
        <Heading>Trip overview</Heading>
        <Link href={`/trips/${trip.id}/edit`} className={linkStyles}>
          <Icon path={icons.pencil} size={16} />
          Edit
        </Link>
      </div>
      <div className="divide-y divide-line text-[15px] *:py-3">
        <Fact icon={icons.calendar}>{days === 0 ? "No dates yet" : `${pillDates(trip)} (${days === 1 ? "1 day" : `${days} days`})`}</Fact>
        <Fact icon={icons.people}>{trip.going === 1 ? "Just you so far" : `${trip.going} travellers`}</Fact>
        <Fact icon={icons.pin}>{trip.place}</Fact>
        {trip.notes && <p className="text-sm leading-normal break-words whitespace-pre-line text-muted">{trip.notes}</p>}
      </div>
      <div className="mt-2 mb-4 empty:hidden">
        <NextTask tripId={trip.id} />
      </div>
      <Picture photo={place?.photo ?? trip.photo} art={artOfCover(trip.cover)} className="h-52 w-full rounded-xl" />
    </aside>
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
    <div ref={row} role="group" aria-label="Days" className="relative -mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] lg:mx-0 lg:px-0">
      {dates.map((date, i) => (
        <button
          key={date}
          type="button"
          aria-pressed={i + 1 === day}
          aria-label={longDay(date)}
          onClick={() => onPick(i + 1)}
          className={`flex min-w-15 flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border py-2 text-[13px] leading-snug lg:max-w-24 lg:text-sm ${i + 1 === day ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-mint"}`}
        >
          <span>{weekday(date)}</span>
          <span className="font-semibold lg:hidden">
            <span className="block text-[17px] leading-tight">{dayNumber(date)}</span>
          </span>
          <span className="lg:hidden">{monthOf(date)}</span>
          <span className="font-semibold max-lg:hidden">
            {dayNumber(date)} {monthOf(date)}
          </span>
        </button>
      ))}
    </div>
  );
}

/** The next thing on the to-do list, whoever does it. */
function NextTask({ tripId }: { tripId: string }) {
  const task = useTasks(tripId).data?.find((t) => !t.done);
  if (!task) return null;
  const note = [task.memberName ?? "You", task.dueDate && dueText(task.dueDate)].filter(Boolean).join(", ");
  return <Strip icon={icons.tick} href={`/trips/${tripId}/todo`} title={`Next: ${task.name}`} note={note} />;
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
    <div className={screenStyles}>
      <SubTop to={onBack} label="Back to the plan" />
      <EditPhoto tripId={trip.id} stopId={stop.id} name={stop.name} photo={stop.photo} shown={shown} art={artOfPlace(stop)} className="h-50 lg:h-72" />
      <Headline note={date && longDay(date)}>{stop.name}</Headline>
      <div className="grid grid-cols-2 gap-2.5">
        <a href={mapOfPlace(stop.name, trip.place)} target="_blank" rel="noreferrer" className={buttonStyles.soft}>
          <Icon path={icons.pin} size={19} />
          Open map
        </a>
        <Button look="outline" icon={icons.check} aria-pressed={stop.visited} onClick={() => update.mutate({ id: stop.id, patch: { visited: !stop.visited } })}>
          {stop.visited ? "Visited" : "Mark visited"}
        </Button>
      </div>
      <StopForm
        place={trip.place}
        stop={stop}
        day={stop.day}
        dayLabels={dayLabels}
        busy={update.isPending}
        error={update.error}
        onSubmit={(patch) => update.mutateAsync({ id: stop.id, patch }).then(() => onSaved(patch.day), () => {})}
      >
        {removing ? (
          <Sureness question={`Remove ${stop.name} from the plan?`} error={remove.error} yes="Remove" busy={remove.isPending} onYes={() => remove.mutate(stop.id, { onSuccess: onBack })} onNo={() => setRemoving(false)} />
        ) : (
          <Button look="dangerText" onClick={() => setRemoving(true)}>
            Remove from plan
          </Button>
        )}
      </StopForm>
    </div>
  );
}

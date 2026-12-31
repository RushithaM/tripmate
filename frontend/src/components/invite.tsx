"use client";

import { dateOfDay, type Invite, joinInput, type Reply } from "@tripmate/shared";
import { useState } from "react";
import { useInvite } from "@/lib/api";
import { clock, longDay, weekday } from "@/lib/dates";
import { artOfPlace, PhotoCredits, photoOfPlace, Picture } from "./picture";
import { TripHero } from "./trip-header";
import { Button, ErrorNote, Field, Heading, inputStyles, Loading } from "./ui";

/** What a friend sees from a share link. */
export function InvitePage({ token }: { token: string }) {
  const { invite, answer } = useInvite(token);
  const trip = invite.data;
  if (invite.error) {
    return (
      <div className="flex min-h-dvh flex-col justify-center gap-4 px-6">
        <ErrorNote error={invite.error} onRetry={() => invite.refetch()} />
      </div>
    );
  }
  if (!trip) return <Loading />;

  const { me } = trip;
  const approved = !!me?.approved;
  return (
    <div className="flex min-h-dvh flex-col">
      <TripHero
        trip={trip}
        title={approved ? undefined : `You’re invited to ${trip.place}`}
        className="h-84"
        note={
          <p className="mt-1.5 text-sm font-medium">
            Planned by {trip.organiser}, {trip.going} going
          </p>
        }
      />
      <div className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-8">
        {approved ? (
          <>
            <Answer trip={trip} answer={answer} />
            <section className="flex flex-col gap-2 px-1">
              <Heading>Who’s going</Heading>
              <p className="break-words">{[trip.organiser, ...trip.friends].join(", ")}</p>
            </section>
            <FullPlan trip={trip} />
          </>
        ) : (
          <>
            <Summary trip={trip} />
            <Answer trip={trip} answer={answer} />
            <p className="text-center text-sm text-muted">No app or login needed. Times and names stay hidden until {trip.organiser} approves you.</p>
          </>
        )}
        <PhotoCredits items={[{ name: trip.place, photo: trip.photo }, ...(approved ? trip.stops.map((s) => ({ name: s.name, photo: photoOfPlace(s, trip.photo) })) : [])]} />
      </div>
    </div>
  );
}

const options: { reply: Reply; label: string }[] = [
  { reply: "in", label: "I’m in" },
  { reply: "maybe", label: "Maybe" },
  { reply: "no", label: "Can’t" },
];

function Answer({ trip, answer }: { trip: Invite; answer: ReturnType<typeof useInvite>["answer"] }) {
  const { me, organiser } = trip;
  const [name, setName] = useState(me?.name ?? "");
  const [changing, setChanging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function reply(value: Reply) {
    const result = joinInput.safeParse({ name, reply: value });
    setProblem(result.success ? null : result.error.issues[0]!.message);
    if (result.success) answer.mutate(result.data, { onSuccess: () => setChanging(false) });
  }

  if (me && !changing) {
    const status = {
      in: me.approved ? "You’re going" : "You’re in",
      maybe: "You said maybe",
      no: "You said you can’t come",
    }[me.reply];
    return (
      <section role="status" className="flex flex-col gap-1 rounded-2xl bg-mint p-5">
        <p className="text-lg font-bold">
          {status}, {me.name}
        </p>
        {!me.approved && me.reply !== "no" && <p>{organiser} needs to approve you. Then the full plan shows here, so keep this link.</p>}
        <button type="button" onClick={() => setChanging(true)} className="min-h-11 cursor-pointer self-start font-bold text-brand hover:text-brand-dark">
          Change my answer
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Your answer" className="flex flex-col gap-3.5 rounded-2xl bg-white shadow-card p-4">
      {!me?.approved && (
        <Field label="Your name">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="Name your friends know" className={inputStyles} />
        </Field>
      )}
      <ErrorNote error={problem ?? answer.error} />
      <div className="grid grid-cols-3 gap-2">
        {options.map(({ reply: value, label }) => (
          <Button key={value} look={value === "in" ? "main" : "outline"} className="px-2!" disabled={answer.isPending} onClick={() => reply(value)}>
            {label}
          </Button>
        ))}
      </div>
    </section>
  );
}

const byDay = (trip: Invite) =>
  [...new Set(trip.stops.map((s) => s.day))].map((day) => ({
    day,
    date: dateOfDay(trip.startDate!, day),
    stops: trip.stops.filter((s) => s.day === day),
  }));

function Summary({ trip }: { trip: Invite }) {
  if (!trip.startDate || trip.stops.length === 0) return null;
  return (
    <dl className="flex flex-col gap-3 rounded-2xl bg-white shadow-card p-5">
      {byDay(trip).map(({ day, date, stops }) => (
        <div key={day} className="flex gap-3">
          <dt className="w-10 shrink-0 font-bold text-brand">{weekday(date)}</dt>
          <dd className="min-w-0 break-words">{stops.map((s) => s.name).join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

function FullPlan({ trip }: { trip: Invite }) {
  if (!trip.startDate || trip.stops.length === 0) return <p className="text-muted">The plan isn’t ready yet. Check back here later.</p>;
  return byDay(trip).map(({ day, date, stops }) => (
    <section key={day} className="flex flex-col gap-3">
      <div className="">
        <Heading>{longDay(date)}</Heading>
      </div>
      {stops.map((stop) => (
        <article key={stop.id} className="flex items-center gap-3.5 rounded-2xl bg-white shadow-card p-2.5">
          <Picture photo={photoOfPlace(stop, trip.photo)} art={artOfPlace(stop.name)} small className="size-19 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-brand">{stop.time ? clock(stop.time) : "Any time"}</p>
            <h3 className="text-[17px] leading-tight font-bold break-words">{stop.name}</h3>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.name}, ${trip.place}`)}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open map for ${stop.name}`}
              className="flex min-h-11 items-center text-[15px] font-bold text-brand hover:text-brand-dark"
            >
              Open map
            </a>
          </div>
        </article>
      ))}
    </section>
  ));
}

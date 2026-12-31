"use client";

import { dateOfDay, type Invite, joinInput, type Reply } from "@tripmate/shared";
import { useMemo, useState } from "react";
import { ApiError, sharedDocumentUrl, useInvite } from "@/lib/api";
import { clock, dueText, longDay, rupees, weekday } from "@/lib/dates";
import { DocumentList, DocumentView, type Source, useOpenDocument, useSavedDocuments } from "./documents";
import { FilePicker } from "./file-picker";
import { artOfPlace, PhotoCredits, photoOfPlace, Picture } from "./picture";
import { TripHero } from "./trip-header";
import { Button, buttonStyles, CopyButton, ErrorNote, Field, Heading, inputStyles, Loading, Pill, TickBox } from "./ui";

/** What a friend sees from a share link. */
export function InvitePage({ token }: { token: string }) {
  const { invite, answer, pay, finishTask, setId } = useInvite(token);
  const trip = invite.data;
  const source = useMemo<Source>(() => ({ scope: token, getUrl: (id) => sharedDocumentUrl(token, id) }), [token]);
  const saved = useSavedDocuments(source, trip?.documents);
  const viewer = useOpenDocument();
  // Without internet the saved trip stays. A clear answer, such as a link that stopped working, replaces it.
  if (invite.error && (!trip || (invite.error instanceof ApiError && invite.error.status >= 400 && invite.error.status < 500))) {
    return (
      <div className="flex min-h-dvh flex-col justify-center gap-4 px-6">
        <ErrorNote error={invite.error} onRetry={() => invite.refetch()} />
      </div>
    );
  }
  if (!trip) return <Loading />;

  const opened = trip.documents.find((d) => d.id === viewer.id);
  if (opened) return <DocumentView document={opened} source={source} onBack={viewer.close} />;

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
            <YourCosts trip={trip} pay={pay} />
            <YourTasks trip={trip} finishTask={finishTask} />
            <DocumentList documents={trip.documents} saved={saved} onOpen={viewer.open} />
            {me.reply === "in" && (
              <section className="flex flex-col gap-3">
                <ErrorNote error={setId.error} />
                <div className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-card">
                  <TickBox done={trip.idReady} label="My ID is ready" onChange={(ready) => setId.mutate(ready)} />
                  <div className="min-w-0">
                    <p className="font-bold">My ID is ready</p>
                    <p className="text-sm text-muted">Just a tick for {trip.organiser}. Don’t send your ID here.</p>
                  </div>
                </div>
              </section>
            )}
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

type Hook = ReturnType<typeof useInvite>;

function YourCosts({ trip, pay }: { trip: Invite; pay: Hook["pay"] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (trip.costs.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <Heading>Your share</Heading>
      <ErrorNote error={pay.error} />
      {trip.costs.map((cost) => {
        const send = (paid: boolean, screenshot?: File | null) => pay.mutate({ costId: cost.id, paid, screenshot }, { onSuccess: () => setOpen(null) });
        return (
          <article key={cost.id} className="flex flex-col gap-3.5 rounded-2xl bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[17px] font-bold break-words">{cost.name}</h3>
                <p className="text-sm text-muted">
                  {rupees(cost.amount)}
                  {cost.dueDate && cost.status === "unpaid" && `, ${dueText(cost.dueDate)}`}
                </p>
              </div>
              {cost.status === "paid" && <Pill look="good">Paid</Pill>}
              {cost.status === "said" && <Pill look="wait">Waiting for a check</Pill>}
              {cost.status === "unpaid" && open !== cost.id && (
                <Button aria-label={`Pay for ${cost.name}`} onClick={() => setOpen(cost.id)}>
                  Pay
                </Button>
              )}
            </div>
            {cost.status === "said" && (
              <div className="text-[15px]">
                <p>{trip.organiser} will confirm once the money shows in their bank.</p>
                <button type="button" disabled={pay.isPending} onClick={() => send(false)} className="min-h-11 cursor-pointer font-bold text-brand hover:text-brand-dark">
                  I haven’t paid yet
                </button>
              </div>
            )}
            {cost.status === "unpaid" && open === cost.id && <PaySteps trip={trip} cost={cost} busy={pay.isPending} onPaid={(screenshot) => send(true, screenshot)} />}
          </article>
        );
      })}
    </section>
  );
}

function PaySteps({ trip, cost, busy, onPaid }: { trip: Invite; cost: Invite["costs"][number]; busy: boolean; onPaid: (screenshot: File | null) => void }) {
  const [screenshot, setScreenshot] = useState<File | null>(null);
  // The standard UPI link. Some UPI apps refuse it for personal IDs, so the ID can be copied too.
  const upi =
    trip.upiId &&
    `upi://pay?${Object.entries({ pa: trip.upiId, pn: trip.organiser, am: cost.amount.toFixed(2), cu: "INR", tn: `${trip.place} ${cost.name}`.slice(0, 50) })
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join("&")}`;
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-4">
      <div className="flex flex-col gap-2.5">
        <h4 className="font-bold">
          1. Pay {trip.organiser} {rupees(cost.amount)}
        </h4>
        {upi ? (
          <>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-soft p-3 pl-4">
              <p className="min-w-0">
                <span className="block text-sm text-muted">UPI ID</span>
                <span className="font-bold break-all">{trip.upiId}</span>
              </p>
              <CopyButton text={trip.upiId!} label="Copy" />
            </div>
            <a href={upi} className={buttonStyles.outline}>
              Open my UPI app
            </a>
            <p className="text-sm text-muted">If your app doesn’t open or refuses, copy the UPI ID and pay from the app.</p>
          </>
        ) : (
          <p className="text-[15px]">{trip.organiser} hasn’t added a UPI ID yet. Ask them how to pay.</p>
        )}
      </div>
      <div className="flex flex-col gap-2.5">
        <h4 className="font-bold">2. Tell {trip.organiser}</h4>
        <FilePicker label="Add a screenshot (optional)" accept="image/*" file={screenshot} onChoose={setScreenshot} />
        <Button disabled={busy} onClick={() => onPaid(screenshot)}>
          {busy ? "Sending…" : "I’ve paid"}
        </Button>
        <p className="text-sm text-muted">The money goes straight to {trip.organiser}. Tripmate never holds it.</p>
      </div>
    </div>
  );
}

function YourTasks({ trip, finishTask }: { trip: Invite; finishTask: Hook["finishTask"] }) {
  if (trip.tasks.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <Heading>Your tasks</Heading>
      <ErrorNote error={finishTask.error} />
      <ul className="flex flex-col gap-2.5">
        {trip.tasks.map((task) => (
          <li key={task.id} className="flex items-center gap-1 rounded-2xl bg-white p-2 shadow-card">
            <TickBox done={task.done} label={task.name} onChange={(done) => finishTask.mutate({ taskId: task.id, done })} />
            <div className="min-w-0 px-1">
              <p className={`font-bold break-words ${task.done ? "text-muted line-through" : ""}`}>{task.name}</p>
              {task.dueDate && !task.done && <p className="text-sm text-muted">{dueText(task.dueDate).replace(/^./, (c) => c.toUpperCase())}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

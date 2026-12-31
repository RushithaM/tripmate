"use client";

import type { Trip } from "@tripmate/shared";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { TripPage } from "@/components/trip-page";
import { BackLink, buttonStyles, ErrorNote, Heading, Loading, Title } from "@/components/ui";
import { useMoney, usePeople, useReminders, useTasks } from "@/lib/api";
import { rupees, shortDay, today } from "@/lib/dates";

export default function RemindPage() {
  return (
    <TripPage>
      {(trip) => (
        <Suspense fallback={<Loading />}>
          <Load trip={trip} />
        </Suspense>
      )}
    </TripPage>
  );
}

type About = { costId?: string; taskId?: string; who: { id: string; name: string }[]; subject: string; message: string; back: string };

const list = (names: string[]) => new Intl.ListFormat("en-IN").format(names);

function Load({ trip }: { trip: Trip }) {
  const query = useSearchParams();
  const [costId, taskId, memberId] = [query.get("cost"), query.get("task"), query.get("member")];
  const money = useMoney(trip.id);
  const tasks = useTasks(trip.id);
  const people = usePeople(trip.id);
  const error = money.error ?? tasks.error ?? people.error;
  if (!money.data || !tasks.data || !people.data) return error ? <ErrorNote error={error} /> : <Loading />;

  const link = people.data.shareToken && `${window.location.origin}/j/${people.data.shareToken}`;
  const byDay = (date: string | null, verb: "send" | "do") => (date ? (date < today() ? ` It was due ${shortDay(date)}.` : ` Can you ${verb} it by ${shortDay(date)}?`) : "");
  let about: About | null = null;

  const cost = money.data.costs.find((c) => c.id === costId);
  const task = tasks.data.find((t) => t.id === taskId);
  if (cost) {
    const who = cost.shares.filter((s) => s.status === "unpaid" && (!memberId || s.memberId === memberId)).map((s) => ({ id: s.memberId, name: s.name }));
    const amount = rupees(cost.amount);
    about = {
      costId: cost.id,
      who,
      subject: `${amount}${who.length > 1 ? " each" : ""}, ${cost.name}`,
      message:
        (memberId
          ? `Hi ${who[0]?.name}, ${amount} for “${cost.name}” on our ${trip.place} trip is still pending.`
          : `Hi all, ${amount} each for “${cost.name}” on our ${trip.place} trip is still pending from ${list(who.map((w) => w.name))}.`) +
        byDay(cost.dueDate, "send") +
        (link ? `\nPay here and tap “I’ve paid”: ${link}` : ""),
      back: `/trips/${trip.id}/money/${cost.id}`,
    };
  } else if (task?.memberId && !task.done) {
    about = {
      taskId: task.id,
      who: [{ id: task.memberId, name: task.memberName! }],
      subject: task.name,
      message: `Hi ${task.memberName}, a reminder about “${task.name}” for our ${trip.place} trip.${byDay(task.dueDate, "do")}` + (link ? `\nTick it off here when it’s done: ${link}` : ""),
      back: `/trips/${trip.id}/todo`,
    };
  }

  if (!about || about.who.length === 0) {
    return (
      <div className="flex flex-col gap-4 px-5 pt-6">
        <BackLink href={about?.back ?? `/trips/${trip.id}`} />
        <p>There’s nobody left to remind about this.</p>
      </div>
    );
  }
  return <Remind tripId={trip.id} about={about} hasLink={!!link} />;
}

function Remind({ tripId, about, hasLink }: { tripId: string; about: About; hasLink: boolean }) {
  const [message, setMessage] = useState(about.message);
  const { list: past, note } = useReminders(tripId);
  const { costId, taskId, who } = about;
  const earlier = (past.data ?? []).filter((r) => (costId ? r.costId === costId : r.taskId === taskId) && who.some((w) => w.id === r.memberId));
  // A reminder to a group is one line for each person, so show each day once.
  const days = [...new Set(earlier.map((r) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long" }).format(new Date(r.at))))];

  return (
    <div className="flex min-h-dvh flex-col gap-5 px-5 pt-6 pb-8">
      <BackLink href={about.back} />
      <header className="flex flex-col gap-1">
        <Title>Remind {who.length === 1 ? who[0]!.name : `${who.length} friends`}</Title>
        <p className="break-words text-muted">{about.subject}</p>
      </header>
      <label className="flex flex-col gap-2">
        <span className="text-[15px] font-semibold">Message</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={7} maxLength={1000} className="w-full resize-none rounded-2xl border border-edge bg-white p-4 text-base leading-normal" />
        <span className="text-sm text-muted">Edit it if you like. In WhatsApp, pick the chat and press send. Nothing is sent until you do.</span>
      </label>
      {!hasLink && <p className="rounded-2xl bg-sand p-4 text-[15px]">This trip has no invite link right now, so the message doesn’t include one. You can create one where the trip says who’s going.</p>}
      {days.length > 0 && (
        <section className="flex flex-col gap-2">
          <Heading>Earlier reminders</Heading>
          <ul>
            {days.map((day) => (
              <li key={day} className="flex justify-between gap-3 border-b border-line py-3 text-[15px]">
                <span className="text-muted">{day}</span>
                <span className="font-semibold">Opened in WhatsApp</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <a
        href={`https://wa.me/?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noreferrer"
        onClick={() => note.mutate({ costId, taskId, memberIds: who.map((w) => w.id) })}
        className={`mt-auto ${buttonStyles.main}`}
      >
        Open WhatsApp
      </a>
    </div>
  );
}

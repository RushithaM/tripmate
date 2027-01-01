"use client";

import type { Trip } from "@tripmate/shared";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TripPage } from "@/components/trip-page";
import { buttonStyles, ErrorNote, Field, FormScreen, Icon, icons, Loading, Pinned, screenStyles, SubTop, Sure, TextBox } from "@/components/ui";
import { useMoney, usePeople, useReminders, useTasks } from "@/lib/api";
import { capital, dueText, momentDay, rupees, shortDay, today } from "@/lib/dates";

export default function RemindPage() {
  return <TripPage>{(trip) => <Load trip={trip} />}</TripPage>;
}

type About = { costId?: string; taskId?: string; who: { id: string; name: string }[]; subject: string; note: string; message: string; back: string };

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
      subject: cost.name,
      note: `${amount}${who.length > 1 ? " each" : ""}${cost.dueDate ? `, ${dueText(cost.dueDate)}` : ""}`,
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
      note: task.dueDate ? capital(dueText(task.dueDate)) : "",
      message: `Hi ${task.memberName}, a reminder about “${task.name}” for our ${trip.place} trip.${byDay(task.dueDate, "do")}` + (link ? `\nTick it off here when it’s done: ${link}` : ""),
      back: `/trips/${trip.id}/todo`,
    };
  }

  if (!about || about.who.length === 0) {
    return (
      <div className={screenStyles}>
        <SubTop to={about?.back ?? `/trips/${trip.id}`} />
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
  const last = earlier.map((r) => r.at).sort().at(-1);

  return (
    <FormScreen to={about.back} title={`Remind ${who.length === 1 ? who[0]!.name : `${who.length} friends`}`}>
      <div className="flex items-center gap-3.5 rounded-2xl bg-mint p-4.5">
        <Icon path={icons.bell} size={25} />
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold break-words">{about.subject}</h2>
          {about.note && <p className="text-[15px]">{about.note}</p>}
        </div>
      </div>
      <Field label="Message" icon={icons.chat}>
        <TextBox value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} className="min-h-40" />
      </Field>
      <Sure>Nothing is sent until you pick the chat and press send in WhatsApp.</Sure>
      {!hasLink && <p className="rounded-2xl bg-amber p-4 text-[15px]">This trip has no invite link right now, so the message doesn’t include one. You can create one under People.</p>}
      {last && (
        <p className="flex items-center gap-3 text-sm text-muted">
          <Icon path={icons.clock} size={20} />
          Last reminder: {momentDay(last)}, opened in WhatsApp
        </p>
      )}
      <Pinned>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => note.mutate({ costId, taskId, memberIds: who.map((w) => w.id) })}
          className={buttonStyles.main}
        >
          <Icon path={icons.chat} size={19} />
          Open WhatsApp
        </a>
      </Pinned>
    </FormScreen>
  );
}

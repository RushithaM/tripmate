"use client";

import { daysBetween, type Member, type Task, type TaskInput, taskInput, type Trip } from "@tripmate/shared";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { TripHeader } from "@/components/trip-header";
import { TripPage } from "@/components/trip-page";
import { Button, ErrorNote, Field, Icon, icons, inputStyles, Loading, TickBox } from "@/components/ui";
import { usePeople, useTaskActions, useTasks } from "@/lib/api";
import { dueText, today } from "@/lib/dates";

export default function TodoPage() {
  return <TripPage>{(trip) => <Todo trip={trip} />}</TripPage>;
}

function Todo({ trip }: { trip: Trip }) {
  const { data: tasks, error, refetch } = useTasks(trip.id);
  const { data: people } = usePeople(trip.id);
  const { add, update, remove } = useTaskActions(trip.id);
  const [open, setOpen] = useState<string | null>(null); // "new", or the id of the task being edited
  const show = (form: string | null) => {
    for (const action of [add, update, remove]) action.reset();
    setOpen(form);
  };

  if (!tasks) return error ? <ErrorNote error={error} onRetry={() => refetch()} /> : <Loading />;
  const friends = people?.members.filter((m) => m.approved) ?? [];
  const finish = (id: string, done: boolean) => update.mutate({ id, patch: { done } });

  return (
    <div>
      <TripHeader trip={trip} tab="todo" />
      <div className="flex flex-col gap-4 px-5 pt-6 pb-10">
        <Nudge trip={trip} tasks={tasks} onDone={(id) => finish(id, true)} />
        {open === null && <ErrorNote error={update.error} />}
        {tasks.length === 0 && open === null && <p className="text-muted">Add what needs doing, such as booking the train, and who does it.</p>}
        <ul className="flex flex-col gap-2.5">
          {tasks.map((task) => (
            <li key={task.id}>
              {open === task.id ? (
                <TaskForm
                  task={task}
                  friends={friends}
                  busy={update.isPending || remove.isPending}
                  error={update.error ?? remove.error}
                  onCancel={() => show(null)}
                  onSubmit={(patch) => update.mutate({ id: task.id, patch }, { onSuccess: () => setOpen(null) })}
                  onDelete={() => remove.mutate(task.id, { onSuccess: () => setOpen(null) })}
                />
              ) : (
                <div className="flex items-center gap-1 rounded-2xl bg-white py-2 pr-2 pl-2 shadow-card">
                  <TickBox done={task.done} label={task.name} onChange={(done) => finish(task.id, done)} />
                  <div className="min-w-0 flex-1 px-1">
                    <p className={`font-bold break-words ${task.done ? "text-muted line-through" : ""}`}>{task.name}</p>
                    <p className="text-sm text-muted">
                      {task.memberName ?? "You"}
                      {task.done ? ", done" : task.dueDate && `, ${dueText(task.dueDate)}`}
                    </p>
                  </div>
                  {task.memberId && !task.done && (
                    <Link
                      href={`/trips/${trip.id}/remind?task=${task.id}&member=${task.memberId}`}
                      aria-label={`Remind ${task.memberName} about ${task.name}`}
                      className="flex min-h-11 items-center rounded-full px-2 text-sm font-semibold text-brand hover:text-brand-dark"
                    >
                      Remind
                    </Link>
                  )}
                  <button type="button" aria-label={`Edit ${task.name}`} onClick={() => show(task.id)} className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-soft">
                    <Icon path={icons.pencil} size={18} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {open === "new" ? (
          <TaskForm
            friends={friends}
            busy={add.isPending}
            error={add.error}
            onCancel={() => show(null)}
            onSubmit={(input) => add.mutate(input, { onSuccess: () => setOpen(null) })}
          />
        ) : (
          <Button look="outline" onClick={() => show("new")}>
            <Icon path={icons.plus} size={18} weight={2.5} />
            Add a task
          </Button>
        )}
      </div>
    </div>
  );
}

const SNOOZE_DAYS = 3;
const snoozeKey = (id: string) => `tripmate-later-${id}`;
const snoozed = (id: string, now: string) => (localStorage.getItem(snoozeKey(id)) ?? "") > now;

/** One of the organiser's own tasks that needs doing soon: due within a week, or a booking within a month of the trip. */
function Nudge({ trip, tasks, onDone }: { trip: Trip; tasks: Task[]; onDone: (id: string) => void }) {
  const [, setLater] = useState(0); // redraws after "Remind me later"
  const now = today();
  if (!trip.endDate || trip.endDate < now) return null;
  const away = daysBetween(now, trip.startDate!);
  const booking = (task: Task) => /^book\b/i.test(task.name);
  const task = tasks.find(
    (t) => !t.done && !t.memberId && !snoozed(t.id, now) && ((t.dueDate && daysBetween(now, t.dueDate) <= 7) || (booking(t) && away <= 30)),
  );
  if (!task) return null;
  const when = away > 1 ? `The trip is ${away} days away.` : away === 1 ? "The trip starts tomorrow." : "The trip has started.";
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
      <div>
        <h2 className="text-[17px] font-bold">{booking(task) ? "Time to book" : "Due soon"}</h2>
        <p className="mt-0.5 text-[15px] break-words">
          “{task.name}” isn’t done yet{task.dueDate && `, and ${task.dueDate < now ? "was" : "is"} ${dueText(task.dueDate, now).replace("was ", "")}`}. {when}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Button className="px-2!" onClick={() => onDone(task.id)}>
          {booking(task) ? "It’s booked" : "It’s done"}
        </Button>
        <Button
          look="outline"
          className="px-2!"
          onClick={() => {
            localStorage.setItem(snoozeKey(task.id), new Date(Date.parse(now) + SNOOZE_DAYS * 86_400_000).toISOString().slice(0, 10));
            setLater((n) => n + 1);
          }}
        >
          Remind me later
        </Button>
      </div>
    </section>
  );
}

function TaskForm({
  task,
  friends,
  busy,
  error,
  onSubmit,
  onCancel,
  onDelete,
}: {
  task?: Task;
  friends: Member[];
  busy: boolean;
  error: Error | null;
  onSubmit: (input: TaskInput) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(task?.name ?? "");
  const [memberId, setMemberId] = useState(task?.memberId ?? "");
  const [due, setDue] = useState(task?.dueDate ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = taskInput.safeParse({ name, memberId: memberId || null, dueDate: due || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <Field label="What needs doing?">
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Book return train" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Who?">
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={inputStyles}>
            <option value="">You</option>
            {friends.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Due (optional)">
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
        </Field>
      </div>
      <ErrorNote error={problem ?? error} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={busy}>
          {task ? "Save" : "Add task"}
        </Button>
        <Button look="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {onDelete && (
        <Button look="danger" disabled={busy} onClick={onDelete}>
          Delete task
        </Button>
      )}
    </form>
  );
}

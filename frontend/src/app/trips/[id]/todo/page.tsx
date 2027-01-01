"use client";

import { daysBetween, type Member, type Task, type TaskInput, taskInput, type Trip } from "@tripmate/shared";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { PhoneTop, TripBar } from "@/components/shell";
import { TripPage } from "@/components/trip-page";
import { Bar, Button, cardStyles, Columns, ErrorNote, Face, Field, Filters, FormScreen, formStyles, Headline, Icon, icons, inputStyles, Loading, pageStyles, Pinned, rowsStyles, rowStyles, Sureness, TickBox } from "@/components/ui";
import { useMe, usePeople, useTaskActions, useTasks } from "@/lib/api";
import { byDate, capital, dueText, today } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function TodoPage() {
  return <TripPage>{(trip) => <Todo trip={trip} />}</TripPage>;
}

type Whose = "everyone" | "you" | "friends";

function Todo({ trip }: { trip: Trip }) {
  const { data: tasks, error, refetch } = useTasks(trip.id);
  const { data: people } = usePeople(trip.id);
  const { add, update, remove } = useTaskActions(trip.id);
  const view = useView();
  const you = useMe().me.data?.name ?? "You";
  const [whose, setWhose] = useState<Whose>("everyone");
  const show = (key: string, value?: string) => {
    for (const action of [add, update, remove]) action.reset();
    view.open(key, value);
  };
  const close = () => view.close();

  const friends = people?.members.filter((m) => m.approved) ?? [];
  const finish = (id: string, done: boolean) => update.mutate({ id, patch: { done } });

  if (view.get("add")) return <TaskForm friends={friends} busy={add.isPending} error={add.error} onClose={close} onSubmit={(input) => add.mutate(input, { onSuccess: close })} />;
  const editing = tasks?.find((t) => t.id === view.get("task"));
  if (editing) {
    return (
      <TaskForm
        task={editing}
        friends={friends}
        busy={update.isPending || remove.isPending}
        error={update.error}
        onClose={close}
        onSubmit={(patch) => update.mutate({ id: editing.id, patch }, { onSuccess: close })}
        onDelete={() => remove.mutate(editing.id, { onSuccess: close })}
        deleteError={remove.error}
      />
    );
  }

  const mixed = tasks?.some((t) => t.memberId) && tasks.some((t) => !t.memberId);
  const shown = tasks?.filter((t) => !mixed || whose === "everyone" || (whose === "friends") === !!t.memberId) ?? [];
  const now = today();
  return (
    <div className={`${pageStyles} pb-(--bar)`}>
      <PhoneTop back />
      <Headline
        of={trip.place}
        note={<span className="max-lg:hidden">What needs doing, and who does it</span>}
        action={
          <Button icon={icons.plus} onClick={() => show("add")}>
            Add task
          </Button>
        }
      >
        To do
      </Headline>
      {tasks ? (
        <Columns
          top={
            tasks.length > 0 && (
              <>
                <Progress tasks={tasks} />
                <Nudge trip={trip} tasks={tasks} onDone={(id) => finish(id, true)} />
              </>
            )
          }
        >
          <ErrorNote error={update.error} />
          {tasks.length === 0 && <p className={`p-5 text-[15px] text-muted ${cardStyles}`}>Add what needs doing, such as booking the train, and who does it.</p>}
          {mixed && (
            <Filters
              label="Whose tasks"
              value={whose}
              onChange={setWhose}
              options={[
                { value: "everyone", label: "Everyone" },
                { value: "you", label: "You" },
                { value: "friends", label: "Friends" },
              ]}
            />
          )}
          {shown.length > 0 && (
            <ul className={rowsStyles}>
              {shown.map((task) => (
                <li key={task.id} className={`flex min-h-16 items-center gap-1.5 py-1.5 ${rowStyles}`}>
                  <TickBox done={task.done} label={task.name} onChange={(done) => finish(task.id, done)} />
                  <button type="button" aria-label={`Edit ${task.name}`} onClick={() => show("task", task.id)} className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-xl text-left hover:text-teal-ink">
                    <span className={`block text-[17px] leading-tight break-words ${task.done ? "line-through" : "font-medium"}`}>{task.name}</span>
                    {task.dueDate && <span className={`mt-0.5 block text-[15px] ${!task.done && task.dueDate < now ? "font-semibold text-amber-ink" : "text-muted"}`}>{!task.done && task.dueDate < now ? capital(dueText(task.dueDate, now)) : byDate(task.dueDate)}</span>}
                  </button>
                  {task.memberId && !task.done && (
                    <Link href={`/trips/${trip.id}/remind?task=${task.id}&member=${task.memberId}`} aria-label={`Remind ${task.memberName} about ${task.name}`} title={`Remind ${task.memberName}`} className="flex size-11 items-center justify-center rounded-full text-teal-ink hover:bg-soft">
                      <Icon path={icons.bell} size={20} />
                    </Link>
                  )}
                  <span title={task.memberName ?? "You"}>
                    <Face name={task.memberName ?? you} className="size-9 text-sm" />
                    <span className="sr-only">For {task.memberName ?? "you"}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Columns>
      ) : error ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <Loading />
      )}
      <Pinned bar className="lg:hidden">
        <Button icon={icons.plus} onClick={() => show("add")}>
          Add task
        </Button>
      </Pinned>
      <TripBar trip={trip} />
    </div>
  );
}

function Progress({ tasks }: { tasks: Task[] }) {
  const done = tasks.filter((t) => t.done).length;
  return (
    <section aria-label="Progress" className="flex flex-col gap-3.5 rounded-2xl bg-soft p-4.5 lg:border lg:border-line lg:bg-white lg:p-5 lg:shadow-card">
      <p className="flex justify-between gap-3 font-semibold">
        <span>
          {done} of {tasks.length} {tasks.length === 1 ? "task" : "tasks"} completed
        </span>
        <span>{Math.round((done / tasks.length) * 100)}%</span>
      </p>
      <div className="flex">
        <Bar part={done / tasks.length} />
      </div>
    </section>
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
  const when = away > 1 ? `The trip is ${away} days away.` : away === 1 ? "The trip starts tomorrow." : away === 0 ? "The trip starts today." : "The trip has started.";
  return (
    <section className="flex flex-col gap-3.5 rounded-2xl bg-mint p-4.5 lg:p-5">
      <div className="flex gap-3.5">
        <Icon path={booking(task) ? icons.train : icons.clock} size={25} />
        <div className="min-w-0">
          <p className="text-sm">{booking(task) ? "Time to book" : "Due soon"}</p>
          <h2 className="text-lg leading-snug font-bold break-words">{task.name}</h2>
          <p className="mt-0.5 text-sm">
            {task.dueDate && `${capital(dueText(task.dueDate, now))}. `}
            {when}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Button className="min-h-11! px-2! text-[15px]!" onClick={() => onDone(task.id)}>
          {booking(task) ? "It’s booked" : "It’s done"}
        </Button>
        <Button
          look="outline"
          className="min-h-11! px-2! text-[15px]!"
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

function TaskForm({ task, friends, busy, error, deleteError, onSubmit, onClose, onDelete }: { task?: Task; friends: Member[]; busy: boolean; error: Error | null; deleteError?: Error | null; onSubmit: (input: TaskInput) => void; onClose: () => void; onDelete?: () => void }) {
  const [name, setName] = useState(task?.name ?? "");
  const [memberId, setMemberId] = useState(task?.memberId ?? "");
  const [due, setDue] = useState(task?.dueDate ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = taskInput.safeParse({ name, memberId: memberId || null, dueDate: due || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <FormScreen to={onClose} back="Back to the list" title={task ? "Edit task" : "Add task"}>
      <form onSubmit={submit} noValidate className={formStyles}>
        <Field label="Task" icon={icons.tick}>
          <input autoFocus={!task} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Book return train" className={inputStyles} />
        </Field>
        <Field label="Due date (optional)" icon={icons.calendar}>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
        </Field>
        <fieldset className="rounded-2xl border border-edge bg-white px-4 pb-2">
          <legend className="sr-only">Who’s doing it?</legend>
          <p aria-hidden="true" className="pt-2.5 text-sm text-muted">
            Who’s doing it?
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {[{ id: "", name: "You" }, ...friends].map((person) => (
              <label key={person.id} className="flex min-w-0 cursor-pointer flex-col items-center gap-1.5 py-2 text-[13px] font-medium has-checked:font-bold">
                <input type="radio" name="who" value={person.id} checked={memberId === person.id} onChange={() => setMemberId(person.id)} className="peer sr-only" />
                <span className="rounded-full outline-offset-2 outline-navy peer-checked:outline-2 peer-focus-visible:outline-3">
                  <Face name={person.name} className="size-11 text-lg" />
                </span>
                <span className="w-full truncate text-center">{person.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <ErrorNote error={problem ?? error} />
        <Pinned>
          <Button type="submit" disabled={busy}>
            {task ? "Save changes" : "Save task"}
          </Button>
          {onDelete &&
            (deleting ? (
              <Sureness question={`Delete “${task!.name}”?`} error={deleteError} yes="Delete" busy={busy} onYes={onDelete} onNo={() => setDeleting(false)} />
            ) : (
              <Button look="dangerText" onClick={() => setDeleting(true)}>
                Delete task
              </Button>
            ))}
        </Pinned>
      </form>
    </FormScreen>
  );
}

"use client";

import { daysBetween, type Member, type Task, type TaskInput, taskInput, type Trip } from "@tripmate/shared";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { TripBar, TripTop } from "@/components/bottom-bar";
import { TripPage } from "@/components/trip-page";
import {
  Back,
  Button,
  Columns,
  ErrorNote,
  Field,
  Filters,
  Headline,
  Icon,
  icons,
  initialOf,
  inputStyles,
  Label,
  linkStyles,
  listStyles,
  Loading,
  pageStyles,
  screenStyles,
  Sureness,
  TickBox,
} from "@/components/ui";
import { usePeople, useTaskActions, useTasks } from "@/lib/api";
import { capital, dueText, today } from "@/lib/dates";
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

  const left = tasks?.filter((t) => !t.done).length ?? 0;
  const shown = tasks?.filter((t) => whose === "everyone" || (whose === "friends") === !!t.memberId) ?? [];
  return (
    <div className={`${pageStyles} pb-32`}>
      <TripTop trip={trip} />
      {tasks ? (
        <>
          <Headline
            icon={icons.list}
            label="To do"
            action={
              tasks.length > 0 && (
                <Button icon={icons.plus} onClick={() => show("add")}>
                  Add a task
                </Button>
              )
            }
          >
            {tasks.length === 0 ? (
              <>
                What needs <em>doing</em>?
              </>
            ) : left === 0 ? (
              <>
                Everything is <em>done</em>
              </>
            ) : (
              <>
                {left === 1 ? "1 thing" : `${left} things`} <em>left</em> before {trip.place}
              </>
            )}
          </Headline>
          <Columns top={<Nudge trip={trip} tasks={tasks} onDone={(id) => finish(id, true)} />}>
          <ErrorNote error={update.error} />
          {tasks.length === 0 ? (
            <>
              <p className="text-[15px] text-muted">Add what needs doing, such as booking the train, and who does it.</p>
              <Button look="outline" icon={icons.plus} onClick={() => show("add")}>
                Add a task
              </Button>
            </>
          ) : (
            <>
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
              {shown.length === 0 && <p className="text-[15px] text-muted">{whose === "you" ? "Nothing for you to do." : "Nothing for friends to do."}</p>}
              {shown.length > 0 && (
                <ul className={listStyles}>
                  {shown.map((task) => (
                    <li key={task.id} className="flex min-h-17.5 items-center gap-1 py-1.5">
                      <TickBox done={task.done} label={task.name} onChange={(done) => finish(task.id, done)} />
                      <button type="button" aria-label={`Edit ${task.name}`} onClick={() => show("task", task.id)} className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-xl text-left hover:text-label">
                        <span className={`block text-base leading-tight font-semibold break-words ${task.done ? "text-muted line-through" : ""}`}>{task.name}</span>
                        <span className="mt-0.5 block text-[13px] text-muted">
                          {task.memberName ?? "You"}
                          {task.done ? ", done" : task.dueDate && `, ${dueText(task.dueDate)}`}
                        </span>
                      </button>
                      {task.memberId && !task.done && (
                        <Link href={`/trips/${trip.id}/remind?task=${task.id}&member=${task.memberId}`} aria-label={`Remind ${task.memberName} about ${task.name}`} className={linkStyles}>
                          <Icon path={icons.bell} size={17} />
                          Remind
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          </Columns>
        </>
      ) : error ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <Loading />
      )}
      <TripBar trip={trip} current="todo" plus={{ label: "Add a task", onClick: () => show("add") }} />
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
  const when = away > 1 ? `The trip is ${away} days away.` : away === 1 ? "The trip starts tomorrow." : away === 0 ? "The trip starts today." : "The trip has started.";
  return (
    <section className="flex flex-col gap-3.5 rounded-[28px] bg-night p-5.5 text-white">
      <Label dark icon={booking(task) ? icons.train : icons.clock}>
        {booking(task) ? "Time to book" : "Due soon"}
      </Label>
      <div>
        <h2 className="text-xl leading-snug font-semibold break-words">{task.name}</h2>
        <p className="mt-0.5 text-sm text-night-muted">
          {task.dueDate && `${capital(dueText(task.dueDate, now))}. `}
          {when}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Button icon={icons.check} className="min-h-12! px-2!" onClick={() => onDone(task.id)}>
          {booking(task) ? "It’s booked" : "It’s done"}
        </Button>
        <button
          type="button"
          className="min-h-12 cursor-pointer rounded-full border border-[#7f958f] px-2 text-[15px] font-semibold hover:bg-night-soft"
          onClick={() => {
            localStorage.setItem(snoozeKey(task.id), new Date(Date.parse(now) + SNOOZE_DAYS * 86_400_000).toISOString().slice(0, 10));
            setLater((n) => n + 1);
          }}
        >
          Remind me later
        </button>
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
    <form onSubmit={submit} noValidate className={`${screenStyles} pb-8`}>
      <Back to={onClose} label="Back to the list" />
      <Headline icon={icons.list} label={task ? "Task" : "New task"}>
        {task ? (
          <>
            Change this <em>task</em>
          </>
        ) : (
          <>
            What needs <em>doing</em>?
          </>
        )}
      </Headline>
      <Field label="Task">
        <input autoFocus={!task} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Book return train" className={inputStyles} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Who’s doing it?</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {[{ id: "", name: "You" }, ...friends].map((person) => (
            <label key={person.id} className="group flex min-w-0 cursor-pointer flex-col items-center gap-2 py-2 text-[13px] font-medium has-checked:font-bold">
              <input type="radio" name="who" value={person.id} checked={memberId === person.id} onChange={() => setMemberId(person.id)} className="peer sr-only" />
              <span className="flex size-12.5 items-center justify-center rounded-full bg-cream text-[19px] font-semibold outline-offset-2 outline-label peer-checked:bg-gold peer-checked:outline-2 peer-focus-visible:outline-3">{initialOf(person.name)}</span>
              <span className="w-full truncate text-center">{person.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Due (optional)">
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
      </Field>
      <ErrorNote error={problem ?? error} />
      <Button type="submit" icon={task ? undefined : icons.plus} disabled={busy}>
        {task ? "Save changes" : "Add task"}
      </Button>
      {!onDelete ? (
        <Button look="text" onClick={onClose}>
          Cancel
        </Button>
      ) : deleting ? (
        <Sureness question={`Delete “${task!.name}”?`} error={deleteError} yes="Delete" busy={busy} onYes={onDelete} onNo={() => setDeleting(false)} />
      ) : (
        <Button look="dangerText" onClick={() => setDeleting(true)}>
          Delete task
        </Button>
      )}
    </form>
  );
}

"use client";

import { dateOfDay, type Invite, joinInput, type Reply } from "@tripmate/shared";
import { type ReactNode, useMemo, useState } from "react";
import { ApiError, sharedDocumentUrl, useInvite } from "@/lib/api";
import { capital, daysAway, dueText, fullWeekday, longDay, rupees, shortTripDates, weekday } from "@/lib/dates";
import { useView } from "@/lib/view";
import { DocumentList, DocumentView, type Source, useSavedDocuments } from "./documents";
import { FilePicker } from "./file-picker";
import { artOfCover, mapOfPlace, photoOfPlace, Picture } from "./picture";
import { Timeline } from "./timeline";
import {
  Back,
  Button,
  buttonStyles,
  Columns,
  CopyButton,
  ErrorNote,
  Fact,
  Field,
  Headline,
  Heading,
  Icon,
  icons,
  inputStyles,
  Label,
  linkStyles,
  listStyles,
  Loading,
  pageStyles,
  Pill,
  Split,
  Strip,
  Sure,
  TickBox,
} from "./ui";

type Hook = ReturnType<typeof useInvite>;

/** What a friend sees from a share link. */
export function InvitePage({ token }: { token: string }) {
  const hook = useInvite(token);
  const { invite, pay } = hook;
  const trip = invite.data;
  const source = useMemo<Source>(() => ({ scope: token, getUrl: (id) => sharedDocumentUrl(token, id) }), [token]);
  const saved = useSavedDocuments(source, trip?.documents);
  const view = useView();
  // Without internet the saved trip stays. A clear answer, such as a link that stopped working, replaces it.
  if (invite.error && (!trip || (invite.error instanceof ApiError && invite.error.status >= 400 && invite.error.status < 500))) {
    return (
      <div className="flex min-h-dvh flex-col justify-center gap-4 px-6 lg:mx-auto lg:max-w-xl">
        <ErrorNote error={invite.error} onRetry={() => invite.refetch()} />
      </div>
    );
  }
  if (!trip) return <Loading />;

  const opened = trip.documents.find((d) => d.id === view.get("doc"));
  if (opened) return <DocumentView document={opened} source={source} onBack={() => view.close()} />;

  const owed = trip.costs.find((c) => c.id === view.get("pay") && c.status === "unpaid");
  if (owed) {
    return (
      <Pay
        trip={trip}
        cost={owed}
        busy={pay.isPending}
        error={pay.error}
        onBack={() => view.close()}
        onPaid={(screenshot) => pay.mutate({ costId: owed.id, paid: true, screenshot }, { onSuccess: () => view.close() })}
      />
    );
  }

  const facts = (
    <div className="flex flex-wrap gap-x-4.5 gap-y-1.5">
      {trip.startDate && <Fact icon={icons.calendar}>{shortTripDates(trip)}</Fact>}
      <Fact icon={icons.people}>{trip.going} going</Fact>
    </div>
  );
  return trip.me?.approved ? (
    <Going
      trip={trip}
      me={trip.me}
      facts={facts}
      hook={hook}
      saved={saved}
      open={(key, id) => {
        pay.reset();
        view.open(key, id);
      }}
    />
  ) : (
    <Invited trip={trip} facts={facts} answer={hook.answer} />
  );
}

/** Before the organiser approves: the photo, the question, and the plan without times or names. */
function Invited({ trip, facts, answer }: { trip: Invite; facts: ReactNode; answer: Hook["answer"] }) {
  return (
    <div className={`${pageStyles} max-lg:pt-[calc(env(safe-area-inset-top)+1.25rem)]! pb-8 lg:flex-row lg:gap-14`}>
      <Picture photo={trip.photo} art={artOfCover(trip.cover)} first className="leaf h-82.5 w-full lg:sticky lg:top-12 lg:h-[calc(100dvh-6rem)] lg:max-h-180 lg:w-1/2" />
      <div className="flex min-w-0 flex-1 flex-col gap-5.5 lg:pt-6">
        <div className="flex flex-col gap-2.5">
          <Headline icon={icons.case} label="You’re invited">
            Come to <em>{trip.place}</em> with {trip.organiser}
          </Headline>
          {facts}
        </div>
        <Answer trip={trip} answer={answer} />
        <Sure>No app or login needed. Times and names stay hidden until {trip.organiser} approves you.</Sure>
        {trip.startDate && trip.stops.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <Heading>The plan so far</Heading>
            <dl className={listStyles}>
              {byDay(trip).map(({ day, date, stops }) => (
                <div key={day} className="flex gap-3.5 py-3 text-[15px]">
                  <dt className="w-9.5 shrink-0 font-semibold text-label">{weekday(date)}</dt>
                  <dd className="min-w-0 break-words">{stops.map((s) => s.name).join(", ")}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}

/** After the organiser approves: the friend's own part first, then the full plan. */
function Going({ trip, me, facts, hook, saved, open }: { trip: Invite; me: NonNullable<Invite["me"]>; facts: ReactNode; hook: Hook; saved: string[]; open: (key: "doc" | "pay", id: string) => void }) {
  const [changing, setChanging] = useState(false);
  const days = daysAway(trip);
  const settled = trip.costs.filter((c) => c.status !== "unpaid");
  const { pay, finishTask, setId, answer } = hook;
  return (
    <div className={`${pageStyles} pb-8`}>
      <div className="flex flex-col gap-2.5">
        <Headline big icon={me.reply === "in" ? icons.check : icons.people} label={`${{ in: "You’re going", maybe: "You said maybe", no: "You can’t come" }[me.reply]}, ${me.name}`}>
          {days !== null && days > 1 ? (
            <>
              {trip.place} in <em>{days} days</em>
            </>
          ) : days === 1 || days === 0 ? (
            <>
              {trip.place} starts <em>{days === 1 ? "tomorrow" : "today"}</em>
            </>
          ) : (
            <>
              Your <em>{trip.place}</em> trip
            </>
          )}
        </Headline>
        {facts}
      </div>
      <Columns
        top={
          <>
            <Picture photo={trip.photo} art={artOfCover(trip.cover)} first className="leaf h-47.5 w-full" />

            {trip.costs
              .filter((c) => c.status === "unpaid")
              .map((cost) => (
                <Strip
                  key={cost.id}
                  icon={icons.rupee}
                  title={`Pay ${rupees(cost.amount)} for ${cost.name}`}
                  note={cost.dueDate ? capital(dueText(cost.dueDate)) : `Straight to ${trip.organiser}`}
                  onClick={() => open("pay", cost.id)}
                />
              ))}
            {settled.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <Heading>Your share</Heading>
                <ErrorNote error={pay.error} />
                <ul className={listStyles}>
                  {settled.map((cost) => (
                    <li key={cost.id} className="py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base leading-tight font-semibold break-words">{cost.name}</p>
                          <p className="mt-0.5 text-[13px] text-muted">{rupees(cost.amount)}</p>
                        </div>
                        {cost.status === "paid" ? <Pill look="good">Paid</Pill> : <Pill look="wait">Waiting for a check</Pill>}
                      </div>
                      {cost.status === "said" && (
                        <>
                          <p className="mt-2 text-sm text-muted">{trip.organiser} will confirm once the money shows in their bank.</p>
                          <button type="button" disabled={pay.isPending} onClick={() => pay.mutate({ costId: cost.id, paid: false })} className={linkStyles}>
                            I haven’t paid yet
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(trip.tasks.length > 0 || me.reply === "in") && (
              <section className="flex flex-col gap-2.5">
                <Heading>Your part</Heading>
                <ErrorNote error={finishTask.error ?? setId.error} />
                <ul className={listStyles}>
                  {trip.tasks.map((task) => (
                    <Tick
                      key={task.id}
                      done={task.done}
                      name={task.name}
                      note={task.done ? "Done" : task.dueDate ? capital(dueText(task.dueDate)) : "Your task"}
                      onChange={(done) => finishTask.mutate({ taskId: task.id, done })}
                    />
                  ))}
                  {me.reply === "in" && <Tick done={trip.idReady} name="My ID is ready" keep note="Just a tick. Don’t send your ID here." onChange={(ready) => setId.mutate(ready)} />}
                </ul>
              </section>
            )}

            {trip.documents.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <Heading>Tickets</Heading>
                <DocumentList documents={trip.documents} note={(d) => (saved.includes(d.fileId) ? "Saved on this device" : "Tap to open")} onOpen={(id) => open("doc", id)} />
              </section>
            )}
          </>
        }
        bottom={
          <>
            <section className="flex flex-col gap-1.5">
              <Heading>Who’s going</Heading>
              <p className="text-[15px] break-words text-muted">{[trip.organiser, ...trip.friends].join(", ")}</p>
            </section>
            {changing ? (
              <section aria-label="Your answer" className="flex flex-col gap-3.5">
                <Replies name={me.name} answer={answer} onDone={() => setChanging(false)} />
                <Button look="text" onClick={() => setChanging(false)}>
                  Keep my answer
                </Button>
              </section>
            ) : (
              <Button look="text" onClick={() => setChanging(true)}>
                Change my answer
              </Button>
            )}
          </>
        }
      >
        {trip.startDate && trip.stops.length > 0 ? (
          byDay(trip).map(({ day, date, stops }) => (
            <section key={day} aria-label={longDay(date)} className="flex flex-col gap-3">
              <Heading>
                Day {day}, {fullWeekday(date)}
              </Heading>
              <Timeline
                stops={stops}
                tripPhoto={trip.photo}
                end={icons.map}
                wrap={(stop, content, className) => (
                  <a href={mapOfPlace(stop.name, trip.place)} target="_blank" rel="noreferrer" aria-label={`Open map for ${stop.name}`} className={className}>
                    {content}
                  </a>
                )}
              />
            </section>
          ))
        ) : (
          <p className="text-[15px] text-muted">The plan isn’t ready yet. Check back here later.</p>
        )}
      </Columns>
    </div>
  );
}

const Tick = ({ done, name, note, keep = false, onChange }: { done: boolean; name: string; note: string; keep?: boolean; onChange: (done: boolean) => void }) => (
  <li className="flex min-h-17.5 items-center gap-1 py-1.5">
    <TickBox done={done} label={name} onChange={onChange} />
    <div className="min-w-0">
      <p className={`text-base leading-tight font-semibold break-words ${done && !keep ? "text-muted line-through" : ""}`}>{name}</p>
      <p className="mt-0.5 text-[13px] text-muted">{note}</p>
    </div>
  </li>
);

function Answer({ trip, answer }: { trip: Invite; answer: Hook["answer"] }) {
  const { me, organiser } = trip;
  const [name, setName] = useState(me?.name ?? "");
  const [changing, setChanging] = useState(false);

  if (me && !changing) {
    return (
      <section role="status" className="flex flex-col items-start gap-1 rounded-3xl bg-cream p-4.5">
        <p className="text-[17px] font-semibold break-words">
          {{ in: "You’re in", maybe: "You said maybe", no: "You said you can’t come" }[me.reply]}, {me.name}
        </p>
        {me.reply !== "no" && <p className="text-[15px]">{organiser} needs to approve you. Then the full plan shows here, so keep this link.</p>}
        <button type="button" onClick={() => setChanging(true)} className={linkStyles}>
          Change my answer
        </button>
      </section>
    );
  }
  return (
    <section aria-label="Your answer" className="flex flex-col gap-5.5">
      <Field label="Your name">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="Name your friends know" className={inputStyles} />
      </Field>
      <Replies name={name} answer={answer} onDone={() => setChanging(false)} />
    </section>
  );
}

function Replies({ name, answer, onDone }: { name: string; answer: Hook["answer"]; onDone: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  function reply(value: Reply) {
    const result = joinInput.safeParse({ name, reply: value });
    setProblem(result.success ? null : result.error.issues[0]!.message);
    if (result.success) answer.mutate(result.data, { onSuccess: onDone });
  }
  return (
    <>
      <ErrorNote error={problem ?? answer.error} />
      <Button icon={icons.check} disabled={answer.isPending} onClick={() => reply("in")}>
        I’m in
      </Button>
      <div className="grid grid-cols-2 gap-2.5">
        <Button look="outline" disabled={answer.isPending} onClick={() => reply("maybe")}>
          Maybe
        </Button>
        <Button look="outline" disabled={answer.isPending} onClick={() => reply("no")}>
          Can’t
        </Button>
      </div>
    </>
  );
}

const byDay = (trip: Invite) =>
  [...new Set(trip.stops.map((s) => s.day))].map((day) => ({
    day,
    date: dateOfDay(trip.startDate!, day),
    stops: trip.stops.filter((s) => s.day === day),
  }));

/** Paying happens in the friend's own UPI app. Here they only find where to pay, and say when they have. */
function Pay({
  trip,
  cost,
  busy,
  error,
  onBack,
  onPaid,
}: {
  trip: Invite;
  cost: Invite["costs"][number];
  busy: boolean;
  error: Error | null;
  onBack: () => void;
  onPaid: (screenshot: File | null) => void;
}) {
  const [screenshot, setScreenshot] = useState<File | null>(null);
  // The standard UPI link. Some UPI apps refuse it for personal IDs, so the ID can be copied too.
  const upi =
    trip.upiId &&
    `upi://pay?${Object.entries({ pa: trip.upiId, pn: trip.organiser, am: cost.amount.toFixed(2), cu: "INR", tn: `${trip.place} ${cost.name}`.slice(0, 50) })
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join("&")}`;
  return (
    <Split
      dark={
        <>
          <Back look="dark" to={onBack} label="Back to the trip" />
          <Headline dark icon={icons.rupee} label={cost.name} note={cost.dueDate ? capital(dueText(cost.dueDate)) : undefined}>
            Send {trip.organiser} <em>{rupees(cost.amount)}</em>
          </Headline>
          {upi ? (
            <>
              <div className="flex items-center gap-3 rounded-3xl bg-white p-3 pl-4.5 text-ink">
                <p className="min-w-0 flex-1">
                  <span className="block text-[13px] text-muted">UPI ID</span>
                  <span className="text-base font-semibold break-all select-all">{trip.upiId}</span>
                </p>
                <CopyButton text={trip.upiId!} label="Copy" className="min-h-11.5! shrink-0 px-4!" />
              </div>
              {/* Computers have no UPI app to open. */}
              <a href={upi} className={`${buttonStyles.main} lg:hidden`}>
                <Icon path={icons.arrow} size={19} />
                Open my UPI app
              </a>
              <p className="text-sm text-night-muted">
                <span className="lg:hidden">If your app refuses, copy the UPI ID and pay from there.</span>
                <span className="max-lg:hidden">Pay this UPI ID from the UPI app on your phone.</span>
              </p>
            </>
          ) : (
            <p className="rounded-3xl bg-night-soft p-4.5 text-[15px]">{trip.organiser} hasn’t added a UPI ID yet. Ask them how to pay.</p>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <Label icon={icons.check}>Once you’ve paid</Label>
        <h2 className="text-[21px] leading-snug font-semibold break-words">Let {trip.organiser} know</h2>
      </div>
      <FilePicker label="Add a screenshot (optional)" icon={icons.camera} accept="image/*" file={screenshot} onChoose={setScreenshot} />
      <Sure>{trip.organiser} confirms when the money shows in their bank. Tripmate never holds it.</Sure>
      <div className="mt-auto flex flex-col gap-4.5">
        <ErrorNote error={error} />
        <Button look="dark" icon={icons.check} disabled={busy} onClick={() => onPaid(screenshot)}>
          {busy ? "Sending…" : "I’ve paid"}
        </Button>
      </div>
    </Split>
  );
}

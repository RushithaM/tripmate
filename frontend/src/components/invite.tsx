"use client";

import { dateOfDay, type Invite, joinInput, type Reply } from "@tripmate/shared";
import { type ReactNode, useMemo, useState } from "react";
import { ApiError, sharedDocumentUrl, useInvite } from "@/lib/api";
import { capital, countdown, daysAway, dueText, fullWeekday, longDay, rupees, tripDates, weekday } from "@/lib/dates";
import { useView } from "@/lib/view";
import { DocumentList, DocumentView, type Source, useSavedDocuments } from "./documents";
import { FilePicker } from "./file-picker";
import { artOfCover, iconOfThing, mapOfPlace, Picture } from "./picture";
import { Timeline } from "./timeline";
import {
  Button,
  buttonStyles,
  cardStyles,
  Columns,
  ErrorNote,
  Fact,
  Faces,
  Field,
  FormScreen,
  Heading,
  Icon,
  icons,
  inputStyles,
  linkStyles,
  listStyles,
  Loading,
  Pill,
  Pinned,
  Strip,
  Sure,
  TickBox,
  useCopy,
  Wordmark,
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

  const owed = trip.costs.find((c) => c.id === view.get("pay") && c.status !== "paid");
  if (owed) {
    return (
      <Pay
        trip={trip}
        cost={owed}
        busy={pay.isPending}
        error={pay.error}
        onBack={() => view.close()}
        onPaid={(screenshot) => pay.mutate({ costId: owed.id, paid: true, screenshot })}
        onUndo={() => pay.mutate({ costId: owed.id, paid: false })}
      />
    );
  }

  return trip.me?.approved ? (
    <Going
      trip={trip}
      me={trip.me}
      hook={hook}
      saved={saved}
      open={(key, id) => {
        pay.reset();
        view.open(key, id);
      }}
    />
  ) : (
    <Invited trip={trip} answer={hook.answer} />
  );
}

/** Before the organiser approves: the photo, the question, and the plan without times or names. */
function Invited({ trip, answer }: { trip: Invite; answer: Hook["answer"] }) {
  return (
    <div className="flex min-h-dvh flex-col lg:mx-auto lg:min-h-0 lg:max-w-5xl lg:px-8 lg:py-12">
      <div className="flex flex-1 flex-col lg:min-h-150 lg:flex-row lg:overflow-hidden lg:rounded-[32px] lg:border lg:border-line lg:bg-white lg:shadow-lift">
        <section className="relative isolate flex h-88 shrink-0 flex-col items-center gap-5 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] text-white lg:h-auto lg:w-1/2 lg:pt-8">
          <Picture photo={trip.photo} art={artOfCover(trip.cover)} first className="absolute! inset-0 -z-10" />
          <div className="scrim absolute inset-0 -z-10" />
          <Wordmark />
          <div className="glass flex max-w-full flex-col gap-1.5 self-start rounded-2xl px-5 py-3 font-semibold">
            <Fact icon={icons.pin}>{trip.place}</Fact>
            {trip.startDate && <Fact icon={icons.calendar}>{tripDates(trip)}</Fact>}
          </div>
        </section>
        <div className="relative -mt-7 flex min-w-0 flex-1 flex-col gap-5 rounded-t-[28px] bg-ground px-5 pt-7 pb-8 lg:m-0 lg:justify-center lg:rounded-none lg:bg-transparent lg:p-12">
          <h1 className="text-[30px] leading-[1.12] font-bold tracking-[-0.02em] text-balance break-words lg:text-4xl">
            Come to {trip.place} with {trip.organiser}
          </h1>
          <p className="flex items-center gap-2.5 self-start rounded-full bg-mint px-4 py-1.5 font-semibold">
            <Icon path={icons.people} size={20} />
            {trip.going} going
          </p>
          <Answer trip={trip} answer={answer} />
          <p className="self-center rounded-lg bg-mint px-3 py-1.5 text-sm font-medium">No account required</p>
          {trip.startDate && trip.stops.length > 0 && (
            <details className="group border-t border-line pt-1">
              <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3.5 rounded-lg text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                <Icon path={icons.list} />
                <span className="flex-1">Itinerary preview</span>
                <span className="group-open:rotate-90">
                  <Icon path={icons.next} size={18} weight={2} />
                </span>
              </summary>
              <dl className={listStyles}>
                {byDay(trip).map(({ day, date, stops }) => (
                  <div key={day} className="flex gap-3.5 py-3 text-[15px]">
                    <dt className="w-9.5 shrink-0 font-bold">{weekday(date)}</dt>
                    <dd className="min-w-0 break-words">{stops.map((s) => s.name).join(", ")}</dd>
                  </div>
                ))}
              </dl>
              <p className="px-1 pt-3 text-sm text-muted">Times and names stay hidden until {trip.organiser} approves you.</p>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}

/** After the organiser approves: the friend's own part first, then the full plan. */
function Going({ trip, me, hook, saved, open }: { trip: Invite; me: NonNullable<Invite["me"]>; hook: Hook; saved: string[]; open: (key: "doc" | "pay", id: string) => void }) {
  const [changing, setChanging] = useState(false);
  const days = daysAway(trip);
  const settled = trip.costs.filter((c) => c.status !== "unpaid");
  const { pay, finishTask, setId, answer } = hook;
  return (
    <div className="lg:mx-auto lg:max-w-[1160px] lg:px-8 lg:pt-8 lg:pb-12">
      <section className="relative isolate flex h-80 flex-col px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-12 text-white lg:h-64 lg:overflow-hidden lg:rounded-3xl lg:p-9">
        <Picture photo={trip.photo} art={artOfCover(trip.cover)} wide first className="absolute! inset-0 -z-10" />
        <div className="scrim lg:scrim-side absolute inset-0 -z-10" />
        <Wordmark />
        <div className="mt-auto flex items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em] break-words lg:text-5xl">{trip.place}</h1>
            {trip.startDate && (
              <div className="font-medium">
                <Fact icon={icons.calendar}>{tripDates(trip)}</Fact>
              </div>
            )}
            {days !== null && days >= 0 && <p className="glass mt-1 rounded-full px-3.5 py-1.5 font-medium">{countdown(trip)}</p>}
          </div>
          <Faces names={[trip.organiser, ...trip.friends]} />
        </div>
      </section>
      <div className="relative -mt-7 rounded-t-[28px] bg-ground px-5 pt-6 pb-8 lg:m-0 lg:rounded-none lg:px-0 lg:pb-0">
      <Columns
        top={
          <>
            <p className="flex items-center gap-3 rounded-2xl bg-mint px-4.5 py-3 text-[17px] font-bold break-words">
              <Icon path={me.reply === "in" ? icons.check : icons.people} />
              {{ in: "You’re going", maybe: "You said maybe", no: "You can’t come" }[me.reply]}, {me.name}
            </p>
            {trip.costs
              .filter((c) => c.status === "unpaid")
              .map((cost) => (
                <Strip
                  key={cost.id}
                  icon={iconOfThing(cost.name, icons.wallet)}
                  title={`Pay ${rupees(cost.amount)} for ${cost.name}`}
                  note={cost.dueDate ? capital(dueText(cost.dueDate)) : `Straight to ${trip.organiser}`}
                  onClick={() => open("pay", cost.id)}
                />
              ))}
            {settled.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <Heading>Your share</Heading>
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
                        <button type="button" onClick={() => open("pay", cost.id)} className={linkStyles}>
                          See this payment
                          <Icon path={icons.next} size={15} weight={2} />
                        </button>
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
                <DocumentList documents={trip.documents} saved={saved} note={(d) => (saved.includes(d.fileId) ? "Saved on this device" : "Tap to open")} onOpen={(id) => open("doc", id)} />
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
          <p className={`p-5 text-[15px] text-muted ${cardStyles}`}>The plan isn’t ready yet. Check back here later.</p>
        )}
      </Columns>
      </div>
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
      <section role="status" className="flex flex-col items-start gap-1 rounded-2xl bg-mint p-4.5">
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
    <section aria-label="Your answer" className="flex flex-col gap-4">
      <Field label="Your name" icon={icons.person}>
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
      <div className="grid grid-cols-3 gap-2.5">
        <Button className="px-2!" disabled={answer.isPending} onClick={() => reply("in")}>
          I’m in
        </Button>
        <Button look="outline" className="px-2!" disabled={answer.isPending} onClick={() => reply("maybe")}>
          Maybe
        </Button>
        <Button look="outline" className="px-2!" disabled={answer.isPending} onClick={() => reply("no")}>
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
  onUndo,
}: {
  trip: Invite;
  cost: Invite["costs"][number];
  busy: boolean;
  error: Error | null;
  onBack: () => void;
  onPaid: (screenshot: File | null) => void;
  onUndo: () => void;
}) {
  const { copied, copy } = useCopy(trip.upiId ?? "");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  // The standard UPI link. Some UPI apps refuse it for personal IDs, so the ID can be copied too.
  const upi =
    trip.upiId &&
    `upi://pay?${Object.entries({ pa: trip.upiId, pn: trip.organiser, am: cost.amount.toFixed(2), cu: "INR", tn: `${trip.place} ${cost.name}`.slice(0, 50) })
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join("&")}`;
  return (
    <FormScreen to={onBack} back="Back to the trip" title={`Pay ${trip.organiser}`} note={cost.dueDate ? capital(dueText(cost.dueDate)) : undefined}>
      <section className="rounded-2xl bg-mint p-5">
        <p className="flex items-center gap-3 text-[17px] font-semibold break-words">
          <Icon path={iconOfThing(cost.name, icons.wallet)} />
          {cost.name}
        </p>
        <p className="mt-1 text-[34px] leading-tight font-bold tracking-[-0.02em]">{rupees(cost.amount)}</p>
        <p className="text-[15px]">Your share (1 of {trip.going})</p>
      </section>
      {cost.status === "said" ? (
        <>
          <section role="status" className="flex gap-3.5 rounded-2xl bg-mint p-4.5">
            <Icon path={icons.clock} size={26} />
            <div>
              <h2 className="text-[17px] font-bold">Pending organiser confirmation</h2>
              <p className="mt-0.5 text-[15px]">Your payment is noted. {trip.organiser} confirms it once the money shows in their bank.</p>
            </div>
          </section>
          <ErrorNote error={error} />
          <Pinned>
            <Button onClick={onBack}>Back to the trip</Button>
            <Button look="text" disabled={busy} onClick={onUndo}>
              I haven’t paid yet
            </Button>
          </Pinned>
        </>
      ) : (
        <>
          {upi ? (
            <>
              <section className="flex flex-col gap-2">
                <h2 className="font-semibold">Pay to organiser</h2>
                <div className="flex items-center gap-3.5 rounded-2xl bg-soft py-1.5 pr-1.5 pl-4">
                  <Icon path={icons.swap} />
                  <span className="min-w-0 flex-1 text-[17px] font-medium break-all select-all">{trip.upiId}</span>
                  <button type="button" aria-label="Copy the UPI ID" onClick={copy} className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold hover:bg-mint">
                    <Icon path={copied ? icons.check : icons.copy} />
                    <span role="status">{copied && "Copied"}</span>
                  </button>
                </div>
              </section>
              {/* Computers have no UPI app to open. */}
              <a href={upi} className={`${buttonStyles.main} lg:hidden`}>
                <Icon path={icons.swap} />
                Pay via UPI
              </a>
              <p className="-mt-1 px-1 text-sm text-muted">
                <span className="lg:hidden">If your app refuses, copy the UPI ID and pay from there.</span>
                <span className="max-lg:hidden">Pay this UPI ID from the UPI app on your phone.</span>
              </p>
            </>
          ) : (
            <p className="rounded-2xl bg-amber p-4.5 text-[15px]">{trip.organiser} hasn’t added a UPI ID yet. Ask them how to pay.</p>
          )}
          <section className="flex flex-col gap-2">
            <h2 className="font-semibold">
              Payment screenshot <span className="font-normal text-muted">(optional)</span>
            </h2>
            <FilePicker label="Add screenshot" icon={icons.image} accept="image/*" file={screenshot} onChoose={setScreenshot} />
          </section>
          <Sure>{trip.organiser} confirms when the money shows in their bank. Tripmate never holds it.</Sure>
          <ErrorNote error={error} />
          <Pinned>
            <Button look="outline" icon={icons.check} disabled={busy} onClick={() => onPaid(screenshot)}>
              {busy ? "Sending…" : "I’ve paid"}
            </Button>
          </Pinned>
        </>
      )}
    </FormScreen>
  );
}

"use client";

import type { Member, Trip } from "@tripmate/shared";
import { useState } from "react";
import { TripTop } from "@/components/bottom-bar";
import { TripPage } from "@/components/trip-page";
import { Button, buttonStyles, Columns, CopyButton, ErrorNote, Headline, Heading, Icon, icons, Initial, linkStyles, listStyles, Loading, pageStyles, Pill, Sureness } from "@/components/ui";
import { useMoney, usePeople, usePeopleActions } from "@/lib/api";
import { rupees, tripDates } from "@/lib/dates";

export default function PeoplePage() {
  return <TripPage>{(trip) => <PeopleScreen trip={trip} />}</TripPage>;
}

type Actions = ReturnType<typeof usePeopleActions>;

function PeopleScreen({ trip }: { trip: Trip }) {
  const { data: people, error, refetch } = usePeople(trip.id);
  const { data: money } = useMoney(trip.id);
  const actions = usePeopleActions(trip.id);

  const asking = people?.members.filter((m) => !m.approved && m.reply !== "no") ?? [];
  const order = { in: 0, maybe: 1, no: 2 };
  const listed = (people?.members.filter((m) => m.approved || m.reply === "no") ?? []).sort((a, b) => order[a.reply] - order[b.reply]);

  return (
    <div className={`${pageStyles} pb-8`}>
      <TripTop trip={trip} on="people" />
      <Headline icon={icons.people} label="Who’s coming">
        {trip.going === 1 ? (
          <>
            Bring your <em>friends</em> along
          </>
        ) : (
          <>
            {trip.going} people are <em>going</em>
          </>
        )}
      </Headline>
      {people ? (
        <Columns bottom={<ShareLink token={people.shareToken} text={`Join our trip to ${trip.place}${trip.startDate ? `, ${tripDates(trip)}` : ""}`} actions={actions} />}>
          <ErrorNote error={actions.approve.error ?? actions.remove.error} />
          {asking.map((m) => (
            <section key={m.id} className="flex flex-col gap-3.5 rounded-3xl bg-cream p-4">
              <div className="flex items-center gap-3">
                <Initial plain name={m.name} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-base leading-tight font-semibold break-words">{m.name} wants to join</h2>
                  <p className="text-[13px] text-[#55594f]">Says {m.reply === "in" ? "“I’m in”" : "“Maybe”"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Button look="dark" disabled={actions.approve.isPending} aria-label={`Approve ${m.name}`} onClick={() => actions.approve.mutate(m.id)}>
                  Approve
                </Button>
                <Button look="outline" disabled={actions.remove.isPending} aria-label={`Decline ${m.name}`} onClick={() => actions.remove.mutate(m.id)}>
                  Decline
                </Button>
              </div>
            </section>
          ))}
          <ul className={listStyles}>
            <li className="flex min-h-17 items-center gap-3 py-2">
              <Initial name="You" />
              <div className="flex-1">
                <p className="text-base leading-tight font-semibold">You</p>
                <p className="text-[13px] text-muted">Organiser</p>
              </div>
              {money && money.costs.length > 0 && <Pill look="good">All paid</Pill>}
            </li>
            {listed.map((m) => (
              <Person key={m.id} member={m} shares={money?.costs.flatMap((cost) => cost.shares.filter((s) => s.memberId === m.id).map((s) => ({ ...s, amount: cost.amount }))) ?? []} actions={actions} />
            ))}
          </ul>
        </Columns>
      ) : error ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <Loading />
      )}
    </div>
  );
}

/** Tapping a friend shows the way to remove them. */
function Person({ member, shares, actions }: { member: Member; shares: { status: string; amount: number }[]; actions: Actions }) {
  const due = shares.filter((s) => s.status === "unpaid").reduce((sum, s) => sum + s.amount, 0);
  const says = shares.some((s) => s.status === "said");
  const [open, setOpen] = useState(false);
  const note = { in: null, maybe: "Maybe", no: "Can’t come" }[member.reply];
  return (
    <li className="py-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-2xl text-left">
        <Initial name={member.name} />
        <span className="min-w-0 flex-1">
          <span className="block text-base leading-tight font-semibold break-words">{member.name}</span>
          {note && <span className="block text-[13px] text-muted">{note}</span>}
        </span>
        {says ? <Pill look="wait">Says paid</Pill> : due > 0 ? <Pill look="due">{rupees(due)} due</Pill> : shares.length > 0 && <Pill look="good">All paid</Pill>}
        <span className={`text-muted ${open ? "rotate-180" : ""}`}>
          <Icon path={icons.down} size={16} />
        </span>
      </button>
      {open && (
        <div className="pt-2 pb-1.5">
          <Sureness
            question={`Remove ${member.name} from this trip? They won’t see the full plan any more.`}
            yes="Remove"
            no="Keep"
            busy={actions.remove.isPending}
            onYes={() => actions.remove.mutate(member.id)}
            onNo={() => {
              setOpen(false);
              actions.remove.reset();
            }}
          />
        </div>
      )}
    </li>
  );
}

function ShareLink({ token, text, actions }: { token: string | null; text: string; actions: Actions }) {
  const [cancelling, setCancelling] = useState(false);
  const { share, cancelLink } = actions;
  const url = token ? `${window.location.origin}/j/${token}` : "";
  return (
    <section className="flex flex-col gap-3.5 rounded-3xl bg-white p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-label">
          <Icon path={icons.link} size={20} />
        </span>
        <div>
          <Heading>Invite link</Heading>
          <p className="text-[13px] text-muted">Nobody joins until you approve them.</p>
        </div>
      </div>
      {token ? (
        <>
          <p className="text-[13px] break-all text-muted select-all">{url}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`https://wa.me/?text=${encodeURIComponent(`${text}: ${url}`)}`} target="_blank" rel="noreferrer" className={`${buttonStyles.main} px-2!`}>
              <Icon path={icons.chat} size={19} />
              WhatsApp
            </a>
            <CopyButton text={url} label="Copy link" className="px-2!" />
          </div>
          {cancelling ? (
            <Sureness
              question="The link will stop working for anyone you haven’t approved. You can make a new one after."
              error={cancelLink.error}
              yes="Cancel link"
              busy={cancelLink.isPending}
              onYes={() => cancelLink.mutate(undefined, { onSuccess: () => setCancelling(false) })}
              onNo={() => setCancelling(false)}
            />
          ) : (
            <button type="button" onClick={() => setCancelling(true)} className={`${linkStyles} justify-center text-[15px]! text-alert!`}>
              Cancel this link
            </button>
          )}
        </>
      ) : (
        <>
          <ErrorNote error={share.error} />
          <Button icon={icons.plus} disabled={share.isPending} onClick={() => share.mutate()}>
            Create invite link
          </Button>
        </>
      )}
    </section>
  );
}

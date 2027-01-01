"use client";

import type { Member, Trip } from "@tripmate/shared";
import { useState } from "react";
import { PhoneTop, TripBar } from "@/components/shell";
import { TripPage } from "@/components/trip-page";
import { Button, buttonStyles, cardStyles, Columns, CopyButton, ErrorNote, Face, FormScreen, Headline, Heading, Icon, icons, linkStyles, Loading, pageStyles, Pill, Pinned, Sureness } from "@/components/ui";
import { useMe, useMoney, usePeople, usePeopleActions } from "@/lib/api";
import { rupees, tripDates } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function PeoplePage() {
  return <TripPage>{(trip) => <PeopleScreen trip={trip} />}</TripPage>;
}

type Actions = ReturnType<typeof usePeopleActions>;

function PeopleScreen({ trip }: { trip: Trip }) {
  const { data: people, error, refetch } = usePeople(trip.id);
  const { data: money } = useMoney(trip.id);
  const actions = usePeopleActions(trip.id);
  const view = useView();
  const you = useMe().me.data?.name ?? "You";

  const asking = people?.members.filter((m) => !m.approved && m.reply !== "no") ?? [];
  const order = { in: 0, maybe: 1, no: 2 };
  const listed = (people?.members.filter((m) => m.approved || m.reply === "no") ?? []).sort((a, b) => order[a.reply] - order[b.reply]);

  const invite = people && <ShareLink token={people.shareToken} text={`Join our trip to ${trip.place}${trip.startDate ? `, ${tripDates(trip)}` : ""}`} actions={actions} />;
  if (view.get("share") && invite) {
    return (
      <FormScreen to={() => view.close()} back="Back to people" title="Share invite link">
        {invite}
      </FormScreen>
    );
  }
  return (
    <div className={`${pageStyles} pb-(--bar)`}>
      <PhoneTop back />
      <Headline of={trip.place} note={<span className="max-lg:hidden">Who’s coming along</span>}>
        People
      </Headline>
      {people ? (
        <Columns
          top={
            <>
              <p className="flex min-h-13 items-center gap-3.5 rounded-2xl bg-mint px-4.5 text-lg font-bold">
                <Icon path={icons.people} size={25} />
                {trip.going === 1 ? "Just you so far" : `${trip.going} going`}
              </p>
              <ErrorNote error={actions.approve.error ?? actions.remove.error} />
              {asking.length > 0 && (
                <section className="flex flex-col gap-4 rounded-2xl bg-soft p-4.5 lg:border lg:border-line lg:bg-white lg:shadow-card">
                  <div className="flex items-center gap-3.5">
                    <Icon path={icons.join} size={25} />
                    <Heading>
                      {asking.length === 1 ? "Join request" : "Join requests"} ({asking.length})
                    </Heading>
                  </div>
                  {asking.map((m) => (
                    <div key={m.id} className="flex flex-col gap-3">
                      <p className="flex items-center gap-3 text-[15px] break-words">
                        <Face name={m.name} />
                        <span className="min-w-0">
                          <b className="font-bold">{m.name}</b> {m.reply === "in" ? "wants to join this trip" : "might join this trip"}
                        </span>
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <Button className="min-h-11!" disabled={actions.approve.isPending} aria-label={`Approve ${m.name}`} onClick={() => actions.approve.mutate(m.id)}>
                          Approve
                        </Button>
                        <Button look="outline" className="min-h-11!" disabled={actions.remove.isPending} aria-label={`Decline ${m.name}`} onClick={() => actions.remove.mutate(m.id)}>
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </>
          }
          bottom={<div className="max-lg:hidden">{invite}</div>}
        >
          <section className="lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:px-5 lg:py-4 lg:shadow-card">
            <Heading>Participants ({listed.length + 1})</Heading>
            <ul className="mt-1 lg:divide-y lg:divide-line">
              <li className="flex min-h-15 items-center gap-3.5 py-1.5">
                <Face name={you} className="size-11 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] leading-tight font-bold break-words">{you === "You" ? "You" : `${you} (You)`}</p>
                  <p className="text-sm text-muted">Trip creator</p>
                </div>
                <Pill look="good">Going</Pill>
                <span className="w-4" />
              </li>
              {listed.map((m) => (
                <Person key={m.id} member={m} shares={money?.costs.flatMap((cost) => cost.shares.filter((s) => s.memberId === m.id).map((s) => ({ ...s, amount: cost.amount }))) ?? []} actions={actions} />
              ))}
            </ul>
          </section>
        </Columns>
      ) : error ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <Loading />
      )}
      <Pinned bar className="lg:hidden">
        <Button look="soft" icon={icons.link} onClick={() => view.open("share")}>
          Share invite link
        </Button>
      </Pinned>
      <TripBar trip={trip} />
    </div>
  );
}

/** Tapping a friend shows the way to remove them. */
function Person({ member, shares, actions }: { member: Member; shares: { status: string; amount: number }[]; actions: Actions }) {
  const due = shares.filter((s) => s.status === "unpaid").reduce((sum, s) => sum + s.amount, 0);
  const says = shares.some((s) => s.status === "said");
  const [open, setOpen] = useState(false);
  const reply = { in: "Going", maybe: "Maybe", no: "Can’t come" }[member.reply];
  const owes = says ? "Says they paid" : due > 0 ? `${rupees(due)} due` : shares.length > 0 ? "All paid" : null;
  return (
    <li className="py-1.5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full cursor-pointer items-center gap-3.5 rounded-xl text-left">
        <Face name={member.name} className="size-11 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] leading-tight font-bold break-words">{member.name}</span>
          {owes && <span className={`block text-sm ${says ? "font-semibold text-amber-ink" : "text-muted"}`}>{owes}</span>}
        </span>
        <Pill look={member.reply === "in" ? "good" : member.reply === "maybe" ? "wait" : "due"}>{reply}</Pill>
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
    <section className={`flex flex-col gap-3.5 p-4.5 lg:p-5 ${cardStyles}`}>
      <div className="flex items-center gap-3.5">
        <Icon path={icons.link} size={25} />
        <div>
          <Heading>Invite link</Heading>
          <p className="text-[13px] text-muted">Nobody joins until you approve them.</p>
        </div>
      </div>
      {token ? (
        <>
          <p className="rounded-xl bg-soft px-3.5 py-3 text-sm break-all select-all">{url}</p>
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

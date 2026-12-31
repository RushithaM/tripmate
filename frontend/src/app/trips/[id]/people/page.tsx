"use client";

import type { Member } from "@tripmate/shared";
import { useParams } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Guard } from "@/components/guard";
import { TripHeader } from "@/components/trip-header";
import { BackLink, Button, ErrorNote, Heading, Loading } from "@/components/ui";
import { usePeople, usePeopleActions, useTrip } from "@/lib/api";
import { tripDates } from "@/lib/dates";

export default function PeoplePage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Guard>
      <People id={id} />
    </Guard>
  );
}

type Actions = ReturnType<typeof usePeopleActions>;

function People({ id }: { id: string }) {
  const { data: trip, error: tripError } = useTrip(id);
  const { data: people, error: peopleError, refetch } = usePeople(id);
  const actions = usePeopleActions(id);
  const error = tripError ?? peopleError;

  if (!trip || !people) {
    if (!error) return <Loading />;
    return (
      <div className="flex flex-col gap-4 px-5 pt-6">
        <BackLink href="/" label="Back to my trips" />
        <ErrorNote error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  const asking = people.members.filter((m) => !m.approved && m.reply !== "no");
  const approved = (reply: Member["reply"]) => people.members.filter((m) => m.approved && m.reply === reply);
  const maybe = approved("maybe");
  const no = people.members.filter((m) => m.reply === "no");

  return (
    <div>
      <TripHeader trip={trip} tab="people" />
      <div className="flex flex-col gap-7 px-5 pt-6 pb-10">
      <ErrorNote error={actions.approve.error ?? actions.remove.error} />

      {asking.length > 0 && (
        <Group title="Asking to join">
          {asking.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 rounded-2xl bg-white shadow-card p-4">
              <div className="flex items-center gap-3">
                <Initial name={m.name} />
                <Name name={m.name} note={m.reply === "in" ? "Says “I’m in”" : "Says “Maybe”"} />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Button disabled={actions.approve.isPending} aria-label={`Approve ${m.name}`} onClick={() => actions.approve.mutate(m.id)}>
                  Approve
                </Button>
                <Button look="outline" disabled={actions.remove.isPending} aria-label={`Decline ${m.name}`} onClick={() => actions.remove.mutate(m.id)}>
                  Decline
                </Button>
              </div>
            </li>
          ))}
        </Group>
      )}

      <Group title="Going">
        <li className="flex min-h-17 items-center gap-3 rounded-2xl bg-white shadow-card px-4 py-2.5">
          <Initial name="You" />
          <Name name="You" note="Organiser" />
        </li>
        {approved("in").map((m) => (
          <Person key={m.id} member={m} actions={actions} />
        ))}
      </Group>
      {maybe.length > 0 && (
        <Group title="Maybe">
          {maybe.map((m) => (
            <Person key={m.id} member={m} actions={actions} />
          ))}
        </Group>
      )}
      {no.length > 0 && (
        <Group title="Can’t come">
          {no.map((m) => (
            <Person key={m.id} member={m} actions={actions} />
          ))}
        </Group>
      )}

      <ShareLink token={people.shareToken} text={`Join our trip to ${trip.place}${trip.startDate ? `, ${tripDates(trip)}` : ""}`} actions={actions} />
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <Heading>{title}</Heading>
      <ul className="flex flex-col gap-2.5">{children}</ul>
    </section>
  );
}

const Initial = ({ name }: { name: string }) => (
  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mint text-lg font-bold text-brand">
    {[...name][0]?.toUpperCase()}
  </span>
);

const Name = ({ name, note }: { name: string; note?: string }) => (
  <div className="min-w-0 flex-1">
    <p className="text-[17px] font-bold break-words">{name}</p>
    {note && <p className="text-[15px] text-muted">{note}</p>}
  </div>
);

function Person({ member, actions }: { member: Member; actions: Actions }) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white shadow-card px-4 py-2.5">
      <div className="flex min-h-12 items-center gap-3">
        <Initial name={member.name} />
        <Name name={member.name} />
        {!asking && (
          <button type="button" aria-label={`Remove ${member.name}`} onClick={() => setAsking(true)} className="min-h-11 cursor-pointer px-1 text-[15px] font-bold text-brand hover:text-brand-dark">
            Remove
          </button>
        )}
      </div>
      {asking && (
        <div className="flex flex-col gap-3 pb-1.5">
          <p className="text-[15px]">Remove {member.name} from this trip? They won’t see the full plan any more.</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button look="danger" disabled={actions.remove.isPending} onClick={() => actions.remove.mutate(member.id)}>
              Remove
            </Button>
            <Button look="outline" onClick={() => setAsking(false)}>
              Keep
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function ShareLink({ token, text, actions }: { token: string | null; text: string; actions: Actions }) {
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { share, cancelLink } = actions;
  const url = token ? `${window.location.origin}/j/${token}` : "";

  async function send() {
    // Phones open their share sheet. Computers without one copy the link.
    if (navigator.share) {
      await navigator.share({ text, url }).catch(() => {}); // closing the sheet counts as an error
      return;
    }
    await copy();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The link is on screen, so it can be copied by hand.
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-sand p-5">
      <Heading>Invite friends</Heading>
      {token ? (
        <>
          <p className="text-[15px]">Send this link. Friends see the plan and say if they’re in, then you approve them. They don’t need an account.</p>
          <p className="rounded-xl bg-white px-4 py-3 text-sm break-all select-all">{url}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button onClick={send}>Share link</Button>
            <Button look="outline" onClick={copy}>
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          <p role="status" className="sr-only">
            {copied && "Link copied"}
          </p>
          <ErrorNote error={cancelLink.error} />
          {cancelling ? (
            <div className="flex flex-col gap-3 pt-1">
              <p className="text-[15px]">The link will stop working for anyone you haven’t approved. You can make a new one after.</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button look="danger" disabled={cancelLink.isPending} onClick={() => cancelLink.mutate(undefined, { onSuccess: () => setCancelling(false) })}>
                  Cancel link
                </Button>
                <Button look="outline" onClick={() => setCancelling(false)}>
                  Keep it
                </Button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setCancelling(true)} className="min-h-11 cursor-pointer text-[15px] font-bold text-brand hover:text-brand-dark">
              Cancel this link
            </button>
          )}
        </>
      ) : (
        <>
          <p className="text-[15px]">Make a link to send on WhatsApp. Nobody joins until you approve them.</p>
          <ErrorNote error={share.error} />
          <Button disabled={share.isPending} onClick={() => share.mutate()}>
            Create invite link
          </Button>
        </>
      )}
    </section>
  );
}

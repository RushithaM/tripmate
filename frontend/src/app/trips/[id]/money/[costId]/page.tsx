"use client";

import type { Cost, Share, Trip } from "@tripmate/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CostForm } from "@/components/cost-form";
import { iconOfThing } from "@/components/picture";
import { Screenshot } from "@/components/screenshot";
import { TripPage } from "@/components/trip-page";
import { Bar, Button, buttonStyles, Columns, ErrorNote, Face, FormScreen, Headline, Icon, icons, linkStyles, listStyles, Loading, pageStyles, Pill, Pinned, screenStyles, SubTop, Sure, Sureness } from "@/components/ui";
import { useMe, useMoney, useMoneyActions } from "@/lib/api";
import { capital, dueText, momentDay, rupees } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function CostPage() {
  return <TripPage>{(trip) => <Load trip={trip} />}</TripPage>;
}

function Load({ trip }: { trip: Trip }) {
  const { costId } = useParams<{ costId: string }>();
  const { data: money, error, refetch } = useMoney(trip.id);
  const cost = money?.costs.find((c) => c.id === costId);
  if (cost) return <OneCost trip={trip} cost={cost} />;
  if (!money && !error) return <Loading />;
  return (
    <div className={screenStyles}>
      <SubTop to={`/trips/${trip.id}/money`} label="Back to Money" />
      <ErrorNote error={error ?? "This cost was removed."} onRetry={error ? () => refetch() : undefined} />
    </div>
  );
}

function OneCost({ trip, cost }: { trip: Trip; cost: Cost }) {
  const router = useRouter();
  const you = useMe().me.data?.name ?? "You";
  const view = useView();
  const { saveCost, removeCost, setPaid } = useMoneyActions(trip.id);
  const [deleting, setDeleting] = useState(false);
  const paid = cost.shares.filter((s) => s.status === "paid").length;
  const unpaid = cost.shares.filter((s) => s.status === "unpaid");
  const people = cost.shares.length + 1;
  const money = `/trips/${trip.id}/money`;
  const remind = (memberId?: string) => `/trips/${trip.id}/remind?cost=${cost.id}${memberId ? `&member=${memberId}` : ""}`;

  if (view.get("edit")) {
    return (
      <CostForm
        cost={cost}
        going={trip.going}
        busy={saveCost.isPending}
        error={saveCost.error}
        onCancel={() => view.close()}
        onSubmit={(input) => saveCost.mutate({ id: cost.id, input }, { onSuccess: () => view.close() })}
      />
    );
  }
  const checking = cost.shares.find((s) => s.memberId === view.get("confirm") && s.status === "said");
  if (checking) {
    return (
      <Confirm
        tripId={trip.id}
        cost={cost}
        share={checking}
        busy={setPaid.isPending}
        error={setPaid.error}
        onBack={() => view.close(money)}
        onAnswer={(value) => setPaid.mutate({ costId: cost.id, memberId: checking.memberId, paid: value }, { onSuccess: () => view.close(money) })}
      />
    );
  }

  return (
    <div className={`${pageStyles} pb-8`}>
      <SubTop to={money} label="Back to Money" />
      <Headline note={cost.dueDate ? capital(dueText(cost.dueDate)) : undefined}>{cost.name}</Headline>
      <Columns
        top={
          <section className="flex flex-col gap-3.5 rounded-2xl bg-mint p-5">
            <Icon path={iconOfThing(cost.name, icons.wallet)} size={28} />
            <div>
              <p className="text-[32px] leading-tight font-bold tracking-[-0.02em]">{rupees(cost.amount)} each</p>
              <p className="text-[15px]">{cost.shares.length === 0 ? "Nobody to share it with yet" : `${rupees(cost.amount * (paid + 1))} paid of ${rupees(cost.amount * people)}`}</p>
            </div>
            <div className="flex">
              <Bar part={(paid + 1) / people} />
            </div>
          </section>
        }
        bottom={
          <>
            {unpaid.length > 1 && (
              <Link href={remind()} className={buttonStyles.main}>
                <Icon path={icons.bell} size={19} />
                Remind everyone unpaid
              </Link>
            )}
            {deleting ? (
              <Sureness
                question={`Delete ${cost.name}? ${cost.shares.length > unpaid.length ? "The record of who paid goes too. " : ""}This can’t be undone.`}
                error={removeCost.error}
                yes="Delete"
                busy={removeCost.isPending}
                onYes={() => removeCost.mutate(cost.id, { onSuccess: () => router.replace(money) })}
                onNo={() => setDeleting(false)}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  look="text"
                  onClick={() => {
                    saveCost.reset();
                    view.open("edit");
                  }}
                >
                  Edit cost
                </Button>
                <Button look="dangerText" onClick={() => setDeleting(true)}>
                  Delete cost
                </Button>
              </div>
            )}
          </>
        }
      >
      <ErrorNote error={setPaid.error} />
      <ul className={listStyles}>
        <li className="flex min-h-17 items-center gap-3 py-3">
          <Face name={you} className="size-11 text-lg" />
          <p className="flex-1 text-base font-semibold">You</p>
          <Pill look="good">Paid</Pill>
        </li>
        {cost.shares.map((share) => (
          <Row
            key={share.memberId}
            tripId={trip.id}
            costId={cost.id}
            share={share}
            busy={setPaid.isPending}
            remindLink={remind(share.memberId)}
            onCheck={() => {
              setPaid.reset();
              view.open("confirm", share.memberId);
            }}
            onPaid={(value) => setPaid.mutate({ costId: cost.id, memberId: share.memberId, paid: value })}
          />
        ))}
      </ul>
      {cost.shares.length === 0 && (
        <p className="text-[15px] text-muted">
          Friends show here once they join and you approve them.{" "}
          <Link href={`/trips/${trip.id}/people`} className="font-semibold text-teal-ink underline">
            Invite friends
          </Link>
        </p>
      )}

      </Columns>
    </div>
  );
}

function Row({ tripId, costId, share, busy, remindLink, onCheck, onPaid }: { tripId: string; costId: string; share: Share; busy: boolean; remindLink: string; onCheck: () => void; onPaid: (paid: boolean) => void }) {
  const [undoing, setUndoing] = useState(false);
  const small = "min-h-11.5! px-2!";
  return (
    <li className="flex flex-col gap-2.5 py-3">
      <div className="flex min-h-11 items-center gap-3">
        <Face name={share.name} className="size-11 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-base leading-tight font-semibold break-words">{share.name}</p>
          {share.status === "unpaid" && <p className="text-[13px] text-muted">Not paid yet</p>}
          {share.status === "said" && (
            <p className="text-[13px] text-muted">
              {share.saidAt && momentDay(share.saidAt)}
              {share.screenshot && ", with a screenshot"}
            </p>
          )}
          {share.status === "paid" && share.screenshot && <Screenshot small tripId={tripId} costId={costId} memberId={share.memberId} name={share.name} />}
        </div>
        {share.status === "paid" && !undoing && (
          <button type="button" aria-label={`Undo ${share.name}’s payment`} onClick={() => setUndoing(true)} className={linkStyles}>
            Undo
          </button>
        )}
        {share.status === "paid" && <Pill look="good">Paid</Pill>}
        {share.status === "said" && <Pill look="wait">Says paid</Pill>}
      </div>
      {share.status === "paid" && undoing && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            look="outline"
            className={small}
            disabled={busy}
            onClick={() => {
              setUndoing(false);
              onPaid(false);
            }}
          >
            Set as not paid
          </Button>
          <Button look="text" className={small} onClick={() => setUndoing(false)}>
            Keep as paid
          </Button>
        </div>
      )}
      {share.status === "said" && (
        <Button icon={icons.arrow} className={small} aria-label={`Check ${share.name}’s payment`} onClick={onCheck}>
          Check payment
        </Button>
      )}
      {share.status === "unpaid" && (
        <div className="grid grid-cols-2 gap-2.5">
          <Link href={remindLink} aria-label={`Remind ${share.name}`} className={`${buttonStyles.main} ${small}`}>
            <Icon path={icons.bell} size={19} />
            Remind
          </Link>
          <Button look="outline" className={small} disabled={busy} aria-label={`Mark ${share.name} as paid in cash`} onClick={() => onPaid(true)}>
            Got cash
          </Button>
        </div>
      )}
    </li>
  );
}

/** A friend says they paid. Only the organiser can see their own bank, so they decide. */
function Confirm({ tripId, cost, share, busy, error, onBack, onAnswer }: { tripId: string; cost: Cost; share: Share; busy: boolean; error: Error | null; onBack: () => void; onAnswer: (paid: boolean) => void }) {
  return (
    <FormScreen to={onBack} back="Back" title={`Did ${share.name}’s ${rupees(cost.amount)} arrive?`} note="Open your bank app and look for it first.">
      <section className="flex flex-col gap-4 rounded-2xl bg-mint p-5">
        <div className="flex items-start gap-3.5">
          <Icon path={iconOfThing(cost.name, icons.wallet)} size={26} />
          <div className="min-w-0">
            <p className="font-semibold break-words">{cost.name}</p>
            <p className="text-[32px] leading-tight font-bold tracking-[-0.02em]">{rupees(cost.amount)}</p>
            <p className="text-[15px]">
              {share.name} says they paid{share.saidAt && ` on ${momentDay(share.saidAt)}`}
            </p>
          </div>
        </div>
        {share.screenshot ? <Screenshot tripId={tripId} costId={cost.id} memberId={share.memberId} name={share.name} /> : <p className="text-sm">No screenshot was added.</p>}
      </section>
      <Sure>Yes marks {share.name}’s share as paid.</Sure>
      <Sure>Not received? It goes back to not paid, and you can remind {share.name}.</Sure>
      <ErrorNote error={error} />
      <Pinned>
        <Button icon={icons.check} disabled={busy} onClick={() => onAnswer(true)}>
          Yes, received
        </Button>
        <Button look="outline" disabled={busy} onClick={() => onAnswer(false)}>
          Not received
        </Button>
      </Pinned>
    </FormScreen>
  );
}

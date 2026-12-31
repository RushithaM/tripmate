"use client";

import type { Cost, Share, Trip } from "@tripmate/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CostForm } from "@/components/cost-form";
import { Screenshot } from "@/components/screenshot";
import { TripPage } from "@/components/trip-page";
import { BackLink, Button, buttonStyles, ErrorNote, Initial, Loading, Pill, Title } from "@/components/ui";
import { useMoney, useMoneyActions } from "@/lib/api";
import { dueText, rupees } from "@/lib/dates";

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
    <div className="flex flex-col gap-4 px-5 pt-6">
      <BackLink href={`/trips/${trip.id}/money`} label="Back to Money" />
      <ErrorNote error={error ?? "This cost was removed."} onRetry={error ? () => refetch() : undefined} />
    </div>
  );
}

function OneCost({ trip, cost }: { trip: Trip; cost: Cost }) {
  const router = useRouter();
  const { saveCost, removeCost, setPaid } = useMoneyActions(trip.id);
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const paid = cost.shares.filter((s) => s.status === "paid").length;
  const unpaid = cost.shares.filter((s) => s.status === "unpaid");
  const money = `/trips/${trip.id}/money`;
  const remind = (memberId?: string) => `/trips/${trip.id}/remind?cost=${cost.id}${memberId ? `&member=${memberId}` : ""}`;

  return (
    <div className="flex min-h-dvh flex-col gap-5 px-5 pt-6 pb-8">
      <BackLink href={money} label="Back to Money" />
      {mode === "edit" ? (
        <CostForm
          cost={cost}
          busy={saveCost.isPending}
          error={saveCost.error}
          onCancel={() => setMode("view")}
          onSubmit={(input) => saveCost.mutate({ id: cost.id, input }, { onSuccess: () => setMode("view") })}
        />
      ) : (
        <header className="flex flex-col gap-1">
          <Title>{cost.name}</Title>
          <p className="text-muted">
            {rupees(cost.amount)} each{cost.dueDate && `, ${dueText(cost.dueDate)}`}
          </p>
        </header>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-card">
        <p className="text-[26px] font-bold">
          {rupees(cost.amount * (paid + 1))} <span className="text-[15px] font-medium text-muted">of {rupees(cost.amount * (cost.shares.length + 1))}</span>
        </p>
        <p className="text-sm text-muted">Your share, plus what you’ve confirmed</p>
      </section>

      <ErrorNote error={setPaid.error} />
      <ul className="flex flex-col gap-2.5">
        <li className="flex min-h-17 items-center gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-card">
          <Initial name="You" />
          <p className="flex-1 text-[17px] font-bold">You</p>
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
            onPaid={(value) => setPaid.mutate({ costId: cost.id, memberId: share.memberId, paid: value })}
          />
        ))}
      </ul>
      {cost.shares.length === 0 && (
        <p className="text-muted">
          Friends show here once they join and you approve them.{" "}
          <Link href={`/trips/${trip.id}/people`} className="font-semibold text-brand underline">
            Invite friends
          </Link>
        </p>
      )}

      <footer className="mt-auto flex flex-col gap-2 pt-4">
        {unpaid.length > 1 && (
          <Link href={remind()} className={buttonStyles.main}>
            Remind everyone unpaid
          </Link>
        )}
        {mode === "delete" ? (
          <div className="flex flex-col gap-3 pt-2">
            <p className="font-semibold">
              Delete {cost.name}? {cost.shares.length > unpaid.length ? "The record of who paid goes too. " : ""}This can’t be undone.
            </p>
            <ErrorNote error={removeCost.error} />
            <div className="grid grid-cols-2 gap-3">
              <Button look="danger" disabled={removeCost.isPending} onClick={() => removeCost.mutate(cost.id, { onSuccess: () => router.replace(money) })}>
                Delete
              </Button>
              <Button look="outline" onClick={() => setMode("view")}>
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          mode === "view" && (
            <div className="grid grid-cols-2 gap-3">
              <Button
                look="text"
                onClick={() => {
                  saveCost.reset();
                  setMode("edit");
                }}
              >
                Edit cost
              </Button>
              <Button look="text" onClick={() => setMode("delete")}>
                Delete cost
              </Button>
            </div>
          )
        )}
      </footer>
    </div>
  );
}

function Row({ tripId, costId, share, busy, remindLink, onPaid }: { tripId: string; costId: string; share: Share; busy: boolean; remindLink: string; onPaid: (paid: boolean) => void }) {
  const [undoing, setUndoing] = useState(false);
  const said = share.saidAt && new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long" }).format(new Date(share.saidAt));
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 shadow-card">
      <div className="flex min-h-11 items-center gap-3">
        <Initial name={share.name} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold break-words">{share.name}</p>
          {share.status !== "paid" && <p className="text-sm text-muted">{share.status === "said" ? `Says paid, ${said}` : "Not paid yet"}</p>}
        </div>
        {share.status === "paid" && (
          <>
            {!undoing && (
              <button type="button" aria-label={`Undo ${share.name}’s payment`} onClick={() => setUndoing(true)} className="min-h-11 cursor-pointer px-1 text-sm font-semibold text-brand hover:text-brand-dark">
                Undo
              </button>
            )}
            <Pill look="good">Paid</Pill>
          </>
        )}
      </div>
      {share.screenshot && <Screenshot tripId={tripId} costId={costId} memberId={share.memberId} name={share.name} />}
      {share.status === "paid" && undoing && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            look="outline"
            className="px-2!"
            disabled={busy}
            onClick={() => {
              setUndoing(false);
              onPaid(false);
            }}
          >
            Set as not paid
          </Button>
          <Button look="text" onClick={() => setUndoing(false)}>
            Keep as paid
          </Button>
        </div>
      )}
      {share.status === "said" && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button className="px-2!" disabled={busy} aria-label={`Confirm ${share.name}’s payment`} onClick={() => onPaid(true)}>
            Confirm
          </Button>
          <Button look="outline" className="px-2!" disabled={busy} aria-label={`${share.name}’s payment not received`} onClick={() => onPaid(false)}>
            Not received
          </Button>
        </div>
      )}
      {share.status === "unpaid" && (
        <div className="grid grid-cols-2 gap-2.5">
          <Link href={remindLink} aria-label={`Remind ${share.name}`} className={buttonStyles.main}>
            Remind
          </Link>
          <Button look="outline" className="px-2!" disabled={busy} aria-label={`Mark ${share.name} as paid`} onClick={() => onPaid(true)}>
            Got cash
          </Button>
        </div>
      )}
    </li>
  );
}

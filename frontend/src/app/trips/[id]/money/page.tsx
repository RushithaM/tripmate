"use client";

import type { Cost, Money as MoneyData, Trip } from "@tripmate/shared";
import Link from "next/link";
import { TripBar, TripTop } from "@/components/bottom-bar";
import { CostForm } from "@/components/cost-form";
import { UpiRow } from "@/components/edit-row";
import { PaidCard } from "@/components/paid-card";
import { TripPage } from "@/components/trip-page";
import { Bar, Button, Columns, ErrorNote, Headline, icons, Loading, pageStyles, Pill, Strip, Sure } from "@/components/ui";
import { useMoney, useMoneyActions } from "@/lib/api";
import { dueText, rupees } from "@/lib/dates";
import { useView } from "@/lib/view";

export default function MoneyPage() {
  return <TripPage>{(trip) => <Money trip={trip} />}</TripPage>;
}

const paidShares = (cost: Cost) => cost.shares.filter((s) => s.status === "paid").length + 1; // the organiser's own share
const sum = (costs: Cost[], shares: (cost: Cost) => number) => costs.reduce((total, cost) => total + cost.amount * shares(cost), 0);

function Money({ trip }: { trip: Trip }) {
  const { data: money, error, refetch } = useMoney(trip.id);
  const { saveCost } = useMoneyActions(trip.id);
  const view = useView();

  if (view.get("add")) {
    return <CostForm going={trip.going} busy={saveCost.isPending} error={saveCost.error} onCancel={() => view.close()} onSubmit={(input) => saveCost.mutate({ input }, { onSuccess: () => view.close() })} />;
  }
  const add = () => {
    saveCost.reset();
    view.open("add");
  };
  return (
    <div className={`${pageStyles} pb-32`}>
      <TripTop trip={trip} />
      {money ? <Costs trip={trip} money={money} onAdd={add} /> : error ? <ErrorNote error={error} onRetry={() => refetch()} /> : <Loading />}
      <TripBar trip={trip} current="money" plus={{ label: "Add a shared cost", onClick: add }} />
    </div>
  );
}

function Costs({ trip, money: { costs, upiId }, onAdd }: { trip: Trip; money: MoneyData; onAdd: () => void }) {
  const total = sum(costs, (c) => c.shares.length + 1);
  const paid = sum(costs, paidShares);
  const shared = costs.some((c) => c.shares.length > 0);
  const said = costs.flatMap((cost) => cost.shares.filter((s) => s.status === "said").map((share) => ({ cost, share })));
  return (
    <>
      <Headline
        icon={icons.rupee}
        label="Shared costs"
        action={
          costs.length > 0 && (
            <Button icon={icons.plus} onClick={onAdd}>
              Add a shared cost
            </Button>
          )
        }
      >
        {costs.length === 0 ? (
          <>
            Split it <em>fairly</em>
          </>
        ) : !shared ? (
          <>
            Ready to <em>share</em>
          </>
        ) : total > paid ? (
          <>
            {rupees(total - paid)} still to <em>come in</em>
          </>
        ) : (
          <>
            Everyone has <em>paid</em>
          </>
        )}
      </Headline>
      <Columns
        top={costs.length > 0 && <PaidCard label="Paid so far" paid={paid} total={total} />}
        bottom={
          <>
            <div className="rounded-3xl bg-white px-4 py-1 shadow-card">
              <UpiRow upiId={upiId} />
            </div>
            <Sure>Money goes straight to you. Tripmate never holds it.</Sure>
          </>
        }
      >
        {costs.length === 0 && (
          <>
            <p className="text-[15px] text-muted">Add what everyone shares, such as the hotel. Friends pay you directly, and you see who still owes.</p>
            <Button look="outline" icon={icons.plus} onClick={onAdd}>
              Add a shared cost
            </Button>
          </>
        )}
        {said.map(({ cost, share }) => (
          <Strip
            key={cost.id + share.memberId}
            icon={icons.bell}
            href={`/trips/${trip.id}/money/${cost.id}?confirm=${share.memberId}`}
            title={`${share.name} says they paid ${rupees(cost.amount)}`}
            note="Check your bank, then confirm"
          />
        ))}
        {costs.length > 0 && (
          <div className="flex flex-col gap-3">
            {costs.map((cost) => (
              <CostCard key={cost.id} tripId={trip.id} cost={cost} />
            ))}
          </div>
        )}
      </Columns>
    </>
  );
}

function CostCard({ tripId, cost }: { tripId: string; cost: Cost }) {
  const paid = paidShares(cost);
  const people = cost.shares.length + 1;
  const all = cost.shares.length > 0 && paid === people;
  return (
    <Link href={`/trips/${tripId}/money/${cost.id}`} className="flex flex-col gap-3.5 rounded-3xl bg-white p-4.5 shadow-card hover:bg-soft">
      <span className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-[17px] font-semibold break-words">{cost.name}</span>
          <span className="block text-sm text-muted">
            {rupees(cost.amount)} each{cost.dueDate && !all && `, ${dueText(cost.dueDate)}`}
          </span>
        </span>
        <Pill look={all ? "good" : "due"}>{cost.shares.length === 0 ? "No friends yet" : all ? "All paid" : `${paid} of ${people} paid`}</Pill>
      </span>
      <Bar part={paid / people} />
    </Link>
  );
}

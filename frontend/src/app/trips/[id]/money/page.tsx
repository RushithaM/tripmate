"use client";

import { type Cost, type Trip, upiInput } from "@tripmate/shared";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { CostForm } from "@/components/cost-form";
import { Screenshot } from "@/components/screenshot";
import { TripHeader } from "@/components/trip-header";
import { TripPage } from "@/components/trip-page";
import { Button, ErrorNote, Field, Heading, Icon, icons, inputStyles, Loading, Pill } from "@/components/ui";
import { useMoney, useMoneyActions } from "@/lib/api";
import { dueText, rupees } from "@/lib/dates";

export default function MoneyPage() {
  return <TripPage>{(trip) => <Money trip={trip} />}</TripPage>;
}

type Actions = ReturnType<typeof useMoneyActions>;

function Money({ trip }: { trip: Trip }) {
  const { data: money, error, refetch } = useMoney(trip.id);
  const actions = useMoneyActions(trip.id);
  const { saveCost, setPaid } = actions;
  const [adding, setAdding] = useState(false);

  if (!money) return error ? <ErrorNote error={error} onRetry={() => refetch()} /> : <Loading />;
  const said = money.costs.flatMap((cost) => cost.shares.filter((s) => s.status === "said").map((share) => ({ cost, share })));

  return (
    <div>
      <TripHeader trip={trip} tab="money" />
      <div className="flex flex-col gap-7 px-5 pt-6 pb-10">
        {(said.length > 0 || setPaid.error) && (
          <section aria-label="Payments to confirm" className="flex flex-col gap-3">
            <ErrorNote error={setPaid.error} />
            {said.map(({ cost, share }) => {
              const answer = (paid: boolean) => setPaid.mutate({ costId: cost.id, memberId: share.memberId, paid });
              return (
                <div key={cost.id + share.memberId} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
                  <div>
                    <p className="text-[17px] font-bold break-words">
                      {share.name} says they paid {rupees(cost.amount)}
                    </p>
                    <p className="mt-0.5 text-[15px]">{cost.name}. Check your bank app first.</p>
                    {share.screenshot && <Screenshot tripId={trip.id} costId={cost.id} memberId={share.memberId} name={share.name} />}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button disabled={setPaid.isPending} className="px-2!" onClick={() => answer(true)}>
                      Yes, received
                    </Button>
                    <Button look="outline" disabled={setPaid.isPending} className="px-2!" onClick={() => answer(false)}>
                      Not received
                    </Button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <section className="flex flex-col gap-3">
          <Heading>Shared costs</Heading>
          {money.costs.length === 0 && !adding && (
            <p className="text-muted">Add what everyone shares, such as the hotel. Friends pay you directly, and you see who still owes.</p>
          )}
          {money.costs.map((cost) => (
            <CostCard key={cost.id} tripId={trip.id} cost={cost} />
          ))}
          {adding ? (
            <CostForm
              busy={saveCost.isPending}
              error={saveCost.error}
              onCancel={() => setAdding(false)}
              onSubmit={(input) => saveCost.mutate({ input }, { onSuccess: () => setAdding(false) })}
            />
          ) : (
            <Button
              look="outline"
              onClick={() => {
                saveCost.reset();
                setAdding(true);
              }}
            >
              <Icon path={icons.plus} size={18} weight={2.5} />
              Add a shared cost
            </Button>
          )}
        </section>

        <Upi upiId={money.upiId} saveUpi={actions.saveUpi} />
        <p className="text-center text-sm text-muted">Money goes straight to you. Tripmate never holds it.</p>
      </div>
    </div>
  );
}

function CostCard({ tripId, cost }: { tripId: string; cost: Cost }) {
  const paid = cost.shares.filter((s) => s.status === "paid").length + 1; // the organiser's own share
  const people = cost.shares.length + 1;
  const all = cost.shares.length > 0 && paid === people;
  return (
    <Link href={`/trips/${tripId}/money/${cost.id}`} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card hover:bg-soft">
      <span className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-[17px] font-bold break-words">{cost.name}</span>
          <span className="block text-sm text-muted">
            {rupees(cost.amount)} each{cost.dueDate && !all && `, ${dueText(cost.dueDate)}`}
          </span>
        </span>
        <Pill look={all ? "good" : "due"}>{cost.shares.length === 0 ? "No friends yet" : all ? "All paid" : `${paid} of ${people} paid`}</Pill>
      </span>
      <span aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-line">
        <span className="rounded-full bg-brand" style={{ width: `${(paid / people) * 100}%` }} />
      </span>
    </Link>
  );
}

function Upi({ upiId, saveUpi }: { upiId: string | null; saveUpi: Actions["saveUpi"] }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(upiId ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = upiInput.safeParse({ upiId: value.trim() || null });
    setProblem(result.success ? null : result.error.issues[0]!.message);
    if (result.success) saveUpi.mutate(result.data.upiId, { onSuccess: () => setEditing(false) });
  }

  if (!editing) {
    return (
      <section className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card">
        <div className="min-w-0">
          <h2 className="text-sm text-muted">Your UPI ID</h2>
          <p className="font-bold break-all">{upiId ?? "Add it so friends can pay you"}</p>
        </div>
        <Button
          look="outline"
          aria-label={upiId ? "Change your UPI ID" : "Add your UPI ID"}
          onClick={() => {
            setValue(upiId ?? "");
            setEditing(true);
          }}
        >
          {upiId ? "Change" : "Add"}
        </Button>
      </section>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <Field label="Your UPI ID" hint="Only friends you’ve approved can see it. Check it carefully, because this is where they send money.">
        <input autoFocus autoCapitalize="none" autoCorrect="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder="name@bank" className={inputStyles} />
      </Field>
      <ErrorNote error={problem ?? saveUpi.error} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={saveUpi.isPending}>
          Save
        </Button>
        <Button look="outline" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

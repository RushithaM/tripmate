"use client";

import type { Cost, Money as MoneyData, Trip } from "@tripmate/shared";
import Link from "next/link";
import { CostForm } from "@/components/cost-form";
import { UpiRow } from "@/components/edit-row";
import { iconOfThing } from "@/components/picture";
import { PhoneTop, TripBar } from "@/components/shell";
import { TripPage } from "@/components/trip-page";
import { Bar, Button, buttonStyles, cardStyles, Columns, Done, ErrorNote, Headline, Heading, Icon, icons, Loading, pageStyles, Pill, Pinned, rowsStyles, rowStyles, RowIcon, Sure } from "@/components/ui";
import { useMoney, useMoneyActions } from "@/lib/api";
import { rupees } from "@/lib/dates";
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
    <div className={`${pageStyles} pb-(--bar)`}>
      <PhoneTop back />
      <Headline
        of={trip.place}
        note={<span className="max-lg:hidden">Shared expenses</span>}
        action={
          <Button icon={icons.plus} onClick={add}>
            Add cost
          </Button>
        }
      >
        Money
      </Headline>
      {money ? <Costs trip={trip} money={money} /> : error ? <ErrorNote error={error} onRetry={() => refetch()} /> : <Loading />}
      <Pinned bar className="lg:hidden">
        <Button icon={icons.plus} onClick={add}>
          Add cost
        </Button>
      </Pinned>
      <TripBar trip={trip} />
    </div>
  );
}

function Costs({ trip, money: { costs, upiId } }: { trip: Trip; money: MoneyData }) {
  const total = sum(costs, (c) => c.shares.length + 1);
  const paid = sum(costs, paidShares);
  const said = costs.flatMap((cost) => cost.shares.filter((s) => s.status === "said").map((share) => ({ cost, share })));
  return (
    <Columns
      top={costs.length > 0 && <Summary paid={paid} total={total} />}
      bottom={
        <>
          <div className={`px-4 py-1 ${cardStyles}`}>
            <UpiRow upiId={upiId} />
          </div>
          <Sure>Money goes straight to you. Tripmate never holds it.</Sure>
        </>
      }
    >
      {costs.length === 0 && <p className={`p-5 text-[15px] text-muted ${cardStyles}`}>Add what everyone shares, such as the hotel. Friends pay you directly, and you see who still owes.</p>}
      {said.map(({ cost, share }) => (
        <Link
          key={cost.id + share.memberId}
          href={`/trips/${trip.id}/money/${cost.id}?confirm=${share.memberId}`}
          className="group flex items-center gap-4 rounded-2xl bg-amber px-4 py-3 hover:brightness-97 lg:order-last lg:bg-mint lg:p-5 lg:max-xl:flex-wrap"
        >
          <span className="text-amber-ink lg:text-ink">
            <Icon path={icons.clock} size={26} />
          </span>
          <span className="min-w-0 flex-1 lg:max-xl:basis-48 leading-snug">
            <span className="block text-[15px] font-medium text-amber-ink lg:text-base lg:font-bold lg:text-ink">Pending verification</span>
            <span className="block font-bold break-words lg:text-[15px] lg:font-normal">
              {rupees(cost.amount)} from {share.name}
              <span className="max-lg:hidden"> for {cost.name}. Check your bank, then confirm.</span>
            </span>
          </span>
          <span className="lg:hidden">
            <Icon path={icons.next} size={18} weight={2} />
          </span>
          <span className={`${buttonStyles.main} group-hover:bg-navy-dark max-lg:hidden`}>Verify payment</span>
        </Link>
      ))}
      {costs.length > 0 && (
        <ul className={rowsStyles}>
          {costs.map((cost) => (
            <CostRow key={cost.id} tripId={trip.id} cost={cost} />
          ))}
        </ul>
      )}
    </Columns>
  );
}

/** What is still to come in, and how far along everyone is. */
function Summary({ paid, total }: { paid: number; total: number }) {
  const part = paid / total;
  return (
    <section aria-label="Summary" className="flex flex-col gap-4 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-5 lg:shadow-card">
      <div className="max-lg:hidden">
        <Heading>Summary</Heading>
        <p className="mt-2 text-3xl font-bold tracking-[-0.02em]">{rupees(paid)}</p>
        <p className="text-[15px] text-muted">paid of {rupees(total)}</p>
      </div>
      <div className="rounded-2xl bg-mint p-5 lg:hidden">
        <Icon path={icons.wallet} size={28} />
        <p className="mt-2 text-[34px] leading-tight font-bold tracking-[-0.02em]">{rupees(total - paid)}</p>
        <p className="text-[15px]">{total > paid ? "remaining" : "remaining, everyone has paid"}</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="lg:hidden">
          {rupees(paid)} paid of {rupees(total)}
        </p>
        <div className="flex items-center gap-3.5">
          <Bar part={part} />
          <span className="text-[15px] lg:hidden">{Math.round(part * 100)}%</span>
        </div>
      </div>
      <dl className="divide-y divide-line text-[15px] max-lg:hidden *:flex *:justify-between *:py-2.5">
        <div>
          <dt>Paid</dt>
          <dd className="font-bold">{rupees(paid)}</dd>
        </div>
        <div>
          <dt>Remaining</dt>
          <dd className="font-bold">{rupees(total - paid)}</dd>
        </div>
      </dl>
    </section>
  );
}

function CostRow({ tripId, cost }: { tripId: string; cost: Cost }) {
  const paid = paidShares(cost);
  const people = cost.shares.length + 1;
  const all = cost.shares.length > 0 && paid === people;
  const total = rupees(cost.amount * people);
  return (
    <li className={rowStyles}>
      <Link href={`/trips/${tripId}/money/${cost.id}`} className="flex min-h-18 items-center gap-4 py-2.5 hover:text-teal-ink lg:min-h-20">
        <RowIcon path={iconOfThing(cost.name, icons.wallet)} />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] leading-snug font-bold break-words">{cost.name}</span>
          <span className="block text-[15px] text-muted lg:hidden">
            {total} • {cost.shares.length === 0 ? "no friends yet" : all ? "All paid" : `${paid}/${people} paid`}
          </span>
          <span className="block text-[15px] text-muted max-lg:hidden">
            {all ? (
              <Pill look="good" icon={icons.check}>
                All paid
              </Pill>
            ) : cost.shares.length === 0 ? (
              "No friends yet"
            ) : (
              `${paid} of ${people} paid`
            )}
          </span>
        </span>
        <span className="text-[17px] font-bold max-lg:hidden">{total}</span>
        {all && (
          <span className="lg:hidden">
            <Done label="Settled" />
          </span>
        )}
        <span className={all ? "max-lg:hidden" : ""}>
          <Icon path={icons.next} size={18} weight={2} />
        </span>
      </Link>
    </li>
  );
}

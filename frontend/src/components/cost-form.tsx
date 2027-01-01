"use client";

import { type Cost, type CostInput, costInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { rupees } from "@/lib/dates";
import { iconOfThing } from "./picture";
import { Button, ErrorNote, Field, FormScreen, formStyles, Icon, icons, inputStyles, Pinned, Select } from "./ui";

/** How many more than the friends who already joined a cost can be split between. */
const MORE = 15;

/**
 * The screen for adding or changing a shared cost. People type the whole bill, and what's saved is
 * each person's share. Everyone who joins owes a share, so it is never split between fewer.
 */
export function CostForm({ cost, going, busy, error, onSubmit, onCancel }: { cost?: Cost; going: number; busy: boolean; error: Error | null; onSubmit: (input: CostInput) => void; onCancel: () => void }) {
  const [name, setName] = useState(cost?.name ?? "");
  const [people, setPeople] = useState(going);
  const [amount, setAmount] = useState(cost ? String(cost.amount * going) : "");
  const [due, setDue] = useState(cost?.dueDate ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const typed = amount.replace(/[₹,\s]/g, "");
  const total = typed ? Number(typed) : Number.NaN;
  const each = Number.isInteger(total) && total > 0 ? Math.ceil(total / people) : undefined;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (typed && each === undefined) return setProblem("Use whole rupees");
    const result = costInput.safeParse({ name, amount: each, dueDate: due || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <FormScreen to={onCancel} title={cost ? "Edit shared cost" : "Add shared cost"}>
      <form onSubmit={submit} noValidate className={formStyles}>
        <Field label="Cost title" icon={iconOfThing(name, icons.wallet)}>
          <input autoFocus={!cost} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Hotel advance" className={inputStyles} />
        </Field>
        <Field label="Total amount" icon={icons.rupee}>
          <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹10,000" className={inputStyles} />
        </Field>
        <Field label="Due date (optional)" icon={icons.calendar}>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Participants" icon={icons.people} hint="Count yourself and friends who haven’t joined yet. Your own share counts as paid.">
          <Select value={people} onChange={(e) => setPeople(Number(e.target.value))}>
            {Array.from({ length: MORE + 1 }, (_, i) => going + i).map((n) => (
              <option key={n} value={n}>
                {n}
                {n === going ? (n === 1 ? " (just you so far)" : " (everyone going)") : ""}
              </option>
            ))}
          </Select>
        </Field>
        <p role="status" className="flex min-h-13 items-center gap-3.5 rounded-2xl bg-mint px-4 text-lg font-bold">
          <Icon path={icons.calculator} />
          {each ? `${rupees(each)} each` : "₹0 each"}
        </p>
        <ErrorNote error={problem ?? error} />
        <Pinned>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : cost ? "Save changes" : "Save cost"}
          </Button>
        </Pinned>
      </form>
    </FormScreen>
  );
}

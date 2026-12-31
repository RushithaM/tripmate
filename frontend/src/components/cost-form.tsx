"use client";

import { type Cost, type CostInput, costInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { Back, Button, ErrorNote, Field, Headline, Icon, icons, inputStyles, screenStyles } from "./ui";

/** The screen for adding or changing a shared cost. */
export function CostForm({ cost, going, busy, error, onSubmit, onCancel }: { cost?: Cost; going: number; busy: boolean; error: Error | null; onSubmit: (input: CostInput) => void; onCancel: () => void }) {
  const [name, setName] = useState(cost?.name ?? "");
  const [amount, setAmount] = useState(cost ? String(cost.amount) : "");
  const [due, setDue] = useState(cost?.dueDate ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const typed = amount.replace(/[₹,\s]/g, "");
    const result = costInput.safeParse({ name, amount: typed ? Number(typed) : undefined, dueDate: due || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className={`${screenStyles} pb-8`}>
      <Back to={onCancel} />
      {cost ? (
        <Headline icon={icons.rupee} label="Shared cost">
          Change <em>{cost.name}</em>
        </Headline>
      ) : (
        <Headline icon={icons.rupee} label="New shared cost">
          What is everyone <em>sharing</em>?
        </Headline>
      )}
      <Field label="What’s it for?">
        <input autoFocus={!cost} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Hotel advance" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Each person pays">
          <span className="relative block">
            <span aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-muted">
              ₹
            </span>
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2,000" className={`${inputStyles} pl-7.5`} />
          </span>
        </Field>
        <Field label="Due (optional)">
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
        </Field>
      </div>
      <p className="flex items-center gap-3 rounded-3xl bg-cream px-4 py-3.5 text-sm leading-[1.45]">
        <span className="text-label">
          <Icon path={icons.people} />
        </span>
        {going > 1 ? `Split between all ${going} people going. Your own share counts as paid.` : "Friends share this once they join and you approve them. Your own share counts as paid."}
      </p>
      <ErrorNote error={problem ?? error} />
      <Button type="submit" icon={cost ? undefined : icons.plus} disabled={busy}>
        {busy ? "Saving…" : cost ? "Save changes" : "Add shared cost"}
      </Button>
      <Button look="text" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  );
}

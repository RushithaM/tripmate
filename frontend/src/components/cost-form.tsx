"use client";

import { type Cost, type CostInput, costInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { Button, ErrorNote, Field, inputStyles } from "./ui";

export function CostForm({
  cost,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  cost?: Cost;
  busy: boolean;
  error: Error | null;
  onSubmit: (input: CostInput) => void;
  onCancel: () => void;
}) {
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
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <Field label="What’s it for?">
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Hotel advance" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Each person pays">
          <span className="relative block">
            <span aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-muted">
              ₹
            </span>
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2000" className={`${inputStyles} pl-8`} />
          </span>
        </Field>
        <Field label="Due (optional)">
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputStyles} />
        </Field>
      </div>
      <ErrorNote error={problem ?? error} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={busy}>
          {cost ? "Save" : "Add cost"}
        </Button>
        <Button look="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

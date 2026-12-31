"use client";

import { type Stop, type StopInput, stopInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { Button, ErrorNote, Field, icons, inputStyles, Select } from "./ui";

export function StopForm({ stop, day, dayLabels, busy, error, onSubmit }: { stop?: Stop; day: number; dayLabels: string[]; busy: boolean; error: Error | null; onSubmit: (input: StopInput) => void }) {
  const [name, setName] = useState(stop?.name ?? "");
  const [time, setTime] = useState(stop?.time ?? "");
  const [onDay, setOnDay] = useState(stop?.day ?? day);
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = stopInput.safeParse({ name, time: time || null, day: onDay });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5.5">
      <Field label="Place or activity">
        <input autoFocus={!stop} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Fort Aguada" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Time (optional)">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Day">
          <Select value={onDay} onChange={(e) => setOnDay(Number(e.target.value))}>
            {dayLabels.map((label, i) => (
              <option key={label} value={i + 1}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <ErrorNote error={problem ?? error} />
      <Button type="submit" icon={stop ? undefined : icons.plus} disabled={busy}>
        {busy ? "Saving…" : stop ? "Save changes" : "Add to the plan"}
      </Button>
    </form>
  );
}

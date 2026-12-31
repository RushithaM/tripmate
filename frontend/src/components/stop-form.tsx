"use client";

import { type Stop, type StopInput, stopInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { EditPhoto } from "./picture";
import { Button, ErrorNote, Field, inputStyles } from "./ui";

export function StopForm({
  tripId,
  stop,
  day,
  dayLabels,
  busy,
  error,
  onSubmit,
  onCancel,
  onDelete,
}: {
  tripId: string;
  stop?: Stop;
  day: number;
  dayLabels: string[];
  busy: boolean;
  error: Error | null;
  onSubmit: (input: StopInput) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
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
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <Field label="Place or activity">
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Fort Aguada" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-[1.3fr_1fr] gap-3">
        <Field label="Time (optional)">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputStyles} />
        </Field>
        <Field label="Day">
          <select value={onDay} onChange={(e) => setOnDay(Number(e.target.value))} className={inputStyles}>
            {dayLabels.map((label, i) => (
              <option key={label} value={i + 1}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {stop && <EditPhoto tripId={tripId} stopId={stop.id} name={stop.name} photo={stop.photo} />}
      <ErrorNote error={problem ?? error} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={busy}>
          {stop ? "Save" : "Add"}
        </Button>
        <Button look="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {onDelete && (
        <Button look="danger" disabled={busy} onClick={onDelete}>
          Remove from plan
        </Button>
      )}
    </form>
  );
}

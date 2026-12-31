"use client";

import { covers, type Trip, type TripInput, tripInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { artOfCover, coverNames, EditPhoto, Picture } from "./picture";
import { Button, ErrorNote, Field, inputStyles } from "./ui";

export function TripForm({
  trip,
  submitLabel,
  busy,
  error,
  onSubmit,
}: {
  trip?: Trip;
  submitLabel: string;
  busy: boolean;
  error: Error | null;
  onSubmit: (input: TripInput) => void;
}) {
  const [place, setPlace] = useState(trip?.place ?? "");
  const [startDate, setStartDate] = useState(trip?.startDate ?? "");
  const [endDate, setEndDate] = useState(trip?.endDate ?? "");
  const [cover, setCover] = useState(trip?.cover ?? "beach");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = tripInput.safeParse({ place, startDate: startDate || null, endDate: endDate || null, cover });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <Field label="Where to?">
        <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} placeholder="Goa" className={inputStyles} />
      </Field>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
              }}
              className={inputStyles}
            />
          </Field>
          <Field label="To">
            <input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} className={inputStyles} />
          </Field>
        </div>
        <p className="text-sm text-muted">Not sure when? Leave both empty to save it as an idea.</p>
      </div>
      {trip && <EditPhoto tripId={trip.id} stopId={null} name={trip.place} photo={trip.photo} />}
      <fieldset>
        <legend className="text-[15px] font-semibold">Drawing</legend>
        <p className="mt-0.5 mb-2.5 text-sm text-muted">We look for a real photo of the place. This shows if there isn’t one.</p>
        <div className="grid grid-cols-5 gap-2">
          {covers.map((option) => (
            <label key={option} className="cursor-pointer text-center text-[13px]">
              <input type="radio" name="cover" value={option} checked={cover === option} onChange={() => setCover(option)} className="peer sr-only" />
              <Picture photo={null} art={artOfCover(option)} className="mb-1 aspect-square w-full rounded-2xl outline-brand peer-checked:outline-3 peer-checked:outline-offset-2 peer-focus-visible:outline-3" />
              <span className="peer-checked:font-bold peer-focus-visible:underline">{coverNames[option]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote error={problem ?? error} />
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}

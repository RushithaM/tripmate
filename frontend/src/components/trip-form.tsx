"use client";

import { covers, type Trip, type TripInput, tripInput } from "@tripmate/shared";
import { type FormEvent, useState } from "react";
import { coverIcons, coverNames } from "./picture";
import { Button, ErrorNote, Field, Icon, icons, inputStyles, Sure } from "./ui";

export function TripForm({ trip, busy, error, onSubmit }: { trip?: Trip; busy: boolean; error: Error | null; onSubmit: (input: TripInput) => void }) {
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
    <form onSubmit={submit} noValidate className="flex flex-col gap-5.5">
      <Field label="Where to?">
        <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} placeholder="Goa" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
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
      {!trip?.startDate && <Sure>Not sure when? Leave both dates empty and it’s saved under Ideas.</Sure>}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">If we can’t find a photo, show</legend>
        <div className="grid grid-cols-5 gap-2">
          {covers.map((option) => (
            <label
              key={option}
              className="flex h-19.5 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[20px] border border-line bg-white text-[11.5px] font-semibold tracking-[-0.03em] has-checked:border-label has-checked:bg-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-label"
            >
              <input type="radio" name="cover" value={option} checked={cover === option} onChange={() => setCover(option)} className="sr-only" />
              <Icon path={coverIcons[option]} />
              {coverNames[option]}
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote error={problem ?? error} />
      <Button type="submit" icon={trip ? undefined : icons.plus} disabled={busy}>
        {busy ? "Saving…" : trip ? "Save changes" : "Add trip"}
      </Button>
    </form>
  );
}

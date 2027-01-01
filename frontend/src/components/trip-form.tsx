"use client";

import { covers, type Trip, type TripInput, tripInput } from "@tripmate/shared";
import { type FormEvent, type ReactNode, useState } from "react";
import { coverIcons, coverNames } from "./picture";
import { Button, ErrorNote, Field, formStyles, Icon, icons, inputStyles, Pinned, TextBox } from "./ui";

/** `children` go under the save button. */
export function TripForm({ trip, busy, error, onSubmit, children }: { trip?: Trip; busy: boolean; error: Error | null; onSubmit: (input: TripInput) => void; children?: ReactNode }) {
  const [place, setPlace] = useState(trip?.place ?? "");
  const [startDate, setStartDate] = useState(trip?.startDate ?? "");
  const [endDate, setEndDate] = useState(trip?.endDate ?? "");
  const [cover, setCover] = useState(trip?.cover ?? "beach");
  const [name, setName] = useState(trip?.name ?? "");
  const [notes, setNotes] = useState(trip?.notes ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = tripInput.safeParse({ place, startDate: startDate || null, endDate: endDate || null, cover, name: name.trim() || null, notes: notes.trim() || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className={formStyles}>
      <Field label="Destination" icon={icons.pin}>
        <input autoFocus={!trip} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} placeholder="Goa" className={inputStyles} />
      </Field>
      <div className="flex flex-col gap-1.5">
        <div className="grid gap-2.5 min-[360px]:grid-cols-2">
          <Field label="From" icon={icons.calendar}>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
              }}
              className={dateStyles}
            />
          </Field>
          <Field label="To" icon={icons.calendar}>
            <input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} className={dateStyles} />
          </Field>
        </div>
        {!trip?.startDate && <p className="px-1 text-[13px] text-muted">Not sure when? Leave both empty and it’s saved under Ideas.</p>}
      </div>
      <Field label="Trip name (optional)" icon={icons.case}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Goa Getaway" className={inputStyles} />
      </Field>
      <Field label="Notes (optional)" icon={icons.note} hint="Only you see these.">
        <TextBox value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Beaches, food and friends" />
      </Field>
      <fieldset>
        <legend className="mb-2 px-1 text-sm text-muted">Picture to use if we can’t find a photo</legend>
        <div className="grid grid-cols-5 gap-2">
          {covers.map((option) => (
            <label
              key={option}
              className="flex h-17 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-line bg-white text-xs font-medium tracking-tight max-[359px]:text-[10.5px] has-checked:border-navy has-checked:bg-mint has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal"
            >
              <input type="radio" name="cover" value={option} checked={cover === option} onChange={() => setCover(option)} className="sr-only" />
              <Icon path={coverIcons[option]} />
              {coverNames[option]}
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote error={problem ?? error} />
      <Pinned>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : trip ? "Save changes" : "Save trip"}
        </Button>
        {children}
      </Pinned>
    </form>
  );
}
/** Two dates share a row, so on phones they are a little smaller and hide the browser's own calendar icon. */
const dateStyles = `${inputStyles} max-lg:text-[15px]! max-lg:[&::-webkit-calendar-picker-indicator]:hidden`;

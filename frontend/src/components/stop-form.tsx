"use client";

import { categories, type Category, type Stop, type StopInput, stopInput } from "@tripmate/shared";
import { type FormEvent, type ReactNode, useState } from "react";
import { kindWords, wordOfPlace } from "./picture";
import { Button, ErrorNote, Field, formStyles, Icon, icons, inputStyles, Pinned, Select, TextBox } from "./ui";

/** `place` is the trip's. `children` go under the save button. */
export function StopForm({ place, stop, day, dayLabels, busy, error, onSubmit, children }: { place: string; stop?: Stop; day: number; dayLabels: string[]; busy: boolean; error: Error | null; onSubmit: (input: StopInput) => void; children?: ReactNode }) {
  const [name, setName] = useState(stop?.name ?? "");
  const [time, setTime] = useState(stop?.time ?? "");
  const [onDay, setOnDay] = useState(stop?.day ?? day);
  const [category, setCategory] = useState<Category | "">(stop?.category ?? "");
  const [notes, setNotes] = useState(stop?.notes ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = stopInput.safeParse({ name, time: time || null, day: onDay, category: category || null, notes: notes.trim() || null });
    setProblem(result.success ? null : (result.error.issues[0]?.message ?? "Check the details"));
    if (result.success) onSubmit(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className={formStyles}>
      {!stop && (
        <p className="flex items-center gap-2 self-start rounded-full bg-mint px-4 py-2 font-medium">
          <Icon path={icons.pin} size={19} />
          {place}
        </p>
      )}
      <Field label="Place name" icon={icons.pin}>
        <input autoFocus={!stop} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Baga Beach" className={inputStyles} />
      </Field>
      <div className="grid grid-cols-[1fr_9.5rem] gap-2.5">
        <Field label="Day" icon={icons.calendar}>
          <Select value={onDay} onChange={(e) => setOnDay(Number(e.target.value))}>
            {dayLabels.map((label, i) => (
              <option key={label} value={i + 1}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Time (optional)">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputStyles} />
        </Field>
      </div>
      <Field label="Category" icon={icons.tag}>
        <Select value={category} onChange={(e) => setCategory(e.target.value as Category | "")}>
          <option value="">{name.trim() ? `${wordOfPlace({ name })} (from the name)` : "Picked from the name"}</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {kindWords[value].word}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notes (optional)" icon={icons.note} hint="Only you see these.">
        <TextBox value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Sunset, drinks and beach time" />
      </Field>
      <ErrorNote error={problem ?? error} />
      <Pinned>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : stop ? "Save changes" : "Save place"}
        </Button>
        {children}
      </Pinned>
    </form>
  );
}

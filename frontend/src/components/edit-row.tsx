"use client";

import { upiInput } from "@tripmate/shared";
import { type ComponentProps, type FormEvent, type ReactNode, useState } from "react";
import { useMe } from "@/lib/api";
import { Button, DetailRow, ErrorNote, Field, icons, inputStyles, linkStyles } from "./ui";

/** A detail that turns into a small form when the person wants to change it. */
export function EditRow({
  icon,
  name,
  shown,
  start,
  action = "Change",
  label = name,
  hint,
  save,
  ...input
}: {
  icon: string;
  name: string;
  shown: ReactNode;
  /** What the field holds when it opens. */
  start: string;
  action?: string;
  label?: string;
  hint?: string;
  /** Throws an error with words for the person when it can't save. */
  save: (value: string) => Promise<unknown>;
} & Omit<ComponentProps<"input">, "name">) {
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save(value!);
      setValue(null);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  }

  if (value === null) {
    return (
      <DetailRow
        icon={icon}
        name={name}
        action={
          <button type="button" aria-label={`${action} ${name.toLowerCase().replace("upi id", "UPI ID")}`} onClick={() => setValue(start)} className={linkStyles}>
            {action}
          </button>
        }
      >
        {shown}
      </DetailRow>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 py-3.5">
      <Field label={label} hint={hint}>
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} className={inputStyles} {...input} />
      </Field>
      <ErrorNote error={error} />
      <div className="grid grid-cols-2 gap-2.5">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
        <Button
          look="outline"
          onClick={() => {
            setValue(null);
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Where friends send money. The same for every trip. */
export function UpiRow({ upiId }: { upiId: string | null }) {
  const { saveUpi } = useMe();
  return (
    <EditRow
      icon={icons.rupee}
      name="Your UPI ID"
      shown={upiId ?? "Add it so friends can pay you"}
      start={upiId ?? ""}
      action={upiId ? "Change" : "Add"}
      hint="Check it carefully, because this is where friends send money."
      placeholder="name@bank"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      save={async (value) => {
        const result = upiInput.safeParse({ upiId: value.trim() || null });
        if (!result.success) throw new Error(result.error.issues[0]!.message);
        await saveUpi.mutateAsync(result.data.upiId);
      }}
    />
  );
}

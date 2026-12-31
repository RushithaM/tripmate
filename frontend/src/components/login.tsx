"use client";

import { type FormEvent, useState } from "react";
import { useSession, usesGoogle } from "@/lib/session";
import { Button, CoverImage, ErrorNote, Field, inputStyles } from "./ui";

export function Login() {
  const { signInWithGoogle, signInForDev } = useSession();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (usesGoogle ? signInWithGoogle() : signInForDev(name));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't log in. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-dvh flex-col">
      <CoverImage cover="mountains" className="h-[38dvh]" />
      <div className="flex flex-1 flex-col gap-3 px-6 pt-7 pb-8">
        <p className="text-[15px] font-bold">Tripmate</p>
        <h1 className="text-3xl font-bold tracking-tight">Every trip, in one place</h1>
        <p className="leading-relaxed text-muted">Plan ahead, day by day, and tick off places as you go.</p>
        <div className="mt-auto flex flex-col gap-4 pt-8">
          <ErrorNote error={error} />
          {!usesGoogle && (
            <Field label="Your name" hint="Test login. Google login replaces this once Supabase is connected.">
              <input required maxLength={80} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} />
            </Field>
          )}
          <Button type="submit" disabled={busy}>
            {usesGoogle ? "Continue with Google" : "Continue"}
          </Button>
        </div>
      </div>
    </form>
  );
}

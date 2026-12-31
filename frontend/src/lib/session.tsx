"use client";

import { createClient } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;

/** Without Supabase settings the app uses a name-only login, which the backend allows only in development. */
export const usesGoogle = supabase !== null;
const DEV_KEY = "tripmate-dev-token";

export async function getToken(): Promise<string | null> {
  if (!supabase) return localStorage.getItem(DEV_KEY);
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

type Status = "loading" | "in" | "out";
type Session = {
  status: Status;
  signInWithGoogle: () => Promise<void>;
  signInForDev: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const queries = useQueryClient();

  useEffect(() => {
    if (!supabase) {
      setStatus(localStorage.getItem(DEV_KEY) ? "in" : "out");
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setStatus(session ? "in" : "out"));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<Session>(
    () => ({
      status,
      async signInWithGoogle() {
        const { error } = await supabase!.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin },
        });
        if (error) throw error;
      },
      async signInForDev(name) {
        const res = await fetch("/api/dev/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error("Couldn't log in. Is the backend running?");
        localStorage.setItem(DEV_KEY, (await res.json()).token);
        setStatus("in");
      },
      async signOut() {
        if (supabase) await supabase.auth.signOut();
        else localStorage.removeItem(DEV_KEY);
        queries.clear(); // don't leave one person's trips on a shared phone
        setStatus("out");
      },
    }),
    [status, queries],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error("SessionProvider is missing");
  return session;
}

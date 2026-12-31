"use client";

import { type AuthError, createClient } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { forgetSaved } from "./offline";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Email links come back with their result after the # in the address. Read it before
// Supabase's client starts, because the client clears it.
const link = new URLSearchParams(typeof window === "undefined" ? "" : window.location.hash.slice(1));
const cameToReset = link.get("type") === "recovery" && link.has("access_token");
/** Set when someone opens an email link that no longer works. */
export const brokenLink = link.has("error_code") || link.has("error");

// The implicit flow lets an email link work in any browser. On iPhones, links open in
// Safari and not in the installed app, where the PKCE flow would fail.
const supabase = url && key ? createClient(url, key, { auth: { flowType: "implicit" } }) : null;

/** Without Supabase settings the app uses a name-only login, which the backend allows only in development. */
export const usesPassword = supabase !== null;
export const MIN_PASSWORD = 8;
const DEV_KEY = "tripmate-dev-token";

/** Supabase keeps the login here, and removes it only when the login has really ended. */
const loginKey = url ? `sb-${new URL(url).hostname.split(".")[0]}-auth-token` : DEV_KEY;
const hasLogin = () => localStorage.getItem(loginKey) !== null;

/** The email of the login on this phone, also without internet. Null for the development login. */
export function loginEmail(): string | null {
  try {
    return JSON.parse(localStorage.getItem(loginKey) ?? "null")?.user?.email ?? null;
  } catch {
    return null;
  }
}

export async function getToken(): Promise<string | null> {
  if (!supabase) return localStorage.getItem(DEV_KEY);
  // Without internet the login can't be renewed. The phone answers with saved trips.
  if (!navigator.onLine) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

const messages: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first. Open the link we sent you.",
  email_address_invalid: "Enter a valid email address.",
  email_address_not_authorized: "We can't send email to this address yet.",
  weak_password: "Choose a stronger password.",
  same_password: "Choose a password you haven't used here before.",
  reauthentication_needed: "Log out and log in again, then change your password.",
  signup_disabled: "New accounts are closed right now.",
  over_email_send_rate_limit: "Too many emails sent. Wait a while, then try again.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
};
function check({ error }: { error: AuthError | null }) {
  if (error) throw new Error(messages[error.code ?? ""] ?? "Something went wrong. Check your connection and try again.");
}

type Status = "loading" | "in" | "out" | "resetting";
type Session = {
  status: Status;
  logIn: (email: string, password: string) => Promise<void>;
  /** Returns true when the person must confirm their email before logging in. */
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  sendReset: (email: string) => Promise<void>;
  setPassword: (password: string) => Promise<void>;
  signInForDev: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [resetting, setResetting] = useState(cameToReset);
  const queries = useQueryClient();

  useEffect(() => {
    if (!supabase) {
      setStatus(localStorage.getItem(DEV_KEY) ? "in" : "out");
      return;
    }
    if (hasLogin()) setStatus("in");
    // No session but a kept login means it couldn't be renewed yet, such as without internet.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setStatus(session || hasLogin() ? "in" : "out"));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<Session>(
    () => ({
      status: status === "in" && resetting ? "resetting" : status,
      async logIn(email, password) {
        check(await supabase!.auth.signInWithPassword({ email, password }));
      },
      async signUp(name, email, password) {
        const result = await supabase!.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
        });
        check(result);
        return !result.data.session;
      },
      async sendReset(email) {
        check(await supabase!.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }));
      },
      async setPassword(password) {
        check(await supabase!.auth.updateUser({ password }));
        setResetting(false);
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
        // This phone only. The default would log the person out everywhere.
        if (supabase) await supabase.auth.signOut({ scope: "local" });
        else localStorage.removeItem(DEV_KEY);
        queries.clear(); // don't leave one person's trips on a shared phone
        await forgetSaved();
        setResetting(false);
        setStatus("out");
      },
    }),
    [status, resetting, queries],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error("SessionProvider is missing");
  return session;
}

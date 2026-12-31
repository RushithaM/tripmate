"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// The names match public/sw.js.
const PAGES = "tripmate-pages";
const STATIC = "tripmate-static";
const DATA = "tripmate-data";
const FILES = "tripmate-files";
const available = () => process.env.NODE_ENV === "production" && typeof caches !== "undefined" && "serviceWorker" in navigator;

/** Saves the current page and its code, so it opens again without internet. */
async function savePage(pathname: string) {
  await navigator.serviceWorker.ready;
  if (!navigator.onLine) return;
  await (await caches.open(PAGES)).add(pathname);
  const code = await caches.open(STATIC);
  const urls = performance.getEntriesByType("resource").map((entry) => entry.name);
  for (const url of new Set(urls)) {
    if (url.startsWith(`${window.location.origin}/_next/static/`) && !(await code.match(url))) await code.add(url);
  }
}

export function useOffline() {
  const pathname = usePathname();
  useEffect(() => {
    if (available()) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    if (!available()) return;
    // Wait until the page has loaded its own code.
    const timer = setTimeout(() => savePage(pathname).catch(() => {}), 2500);
    return () => clearTimeout(timer);
  }, [pathname]);
}

/** Leaves nothing of one person's trips on a shared phone. */
export async function forgetSaved() {
  if (typeof caches === "undefined") return;
  await Promise.all([DATA, FILES].map((name) => caches.delete(name))).catch(() => {});
}

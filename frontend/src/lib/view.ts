"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * A screen on top of its page, named in the address, such as "?add=1". The phone's back button
 * closes it, and it opens without asking the server for a page, so it works without internet.
 */
export function useView() {
  const params = useSearchParams();
  const router = useRouter();
  const pushed = useRef(false);
  const open = params.toString() !== "";
  useEffect(() => {
    if (!open) pushed.current = false;
  }, [open]);
  return {
    get: (key: string) => params.get(key),
    open(key: string, value = "1") {
      pushed.current = true;
      window.history.pushState(null, "", `?${new URLSearchParams({ [key]: value })}`);
      window.scrollTo(0, 0);
    },
    /** Goes back to the page. Someone who came straight to this screen can go somewhere better. */
    close(elsewhere?: string) {
      if (pushed.current) window.history.back();
      else if (elsewhere) router.replace(elsewhere);
      else window.history.replaceState(null, "", window.location.pathname);
    },
  };
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { screenshotUrl } from "@/lib/api";
import { ErrorNote } from "./ui";

/** A friend's payment screenshot, opened only when the organiser asks for it. */
export function Screenshot({ tripId, costId, memberId, name }: { tripId: string; costId: string; memberId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const link = useQuery({
    queryKey: ["screenshot", costId, memberId],
    queryFn: () => screenshotUrl(tripId, costId, memberId),
    enabled: open,
    gcTime: 0, // the link stops working after a few minutes
  });
  return (
    <div className="flex flex-col gap-2">
      <button type="button" aria-expanded={open} aria-label={`${open ? "Hide" : "See"} ${name}’s screenshot`} onClick={() => setOpen(!open)} className="min-h-11 cursor-pointer self-start font-bold text-brand hover:text-brand-dark">
        {open ? "Hide screenshot" : "See screenshot"}
      </button>
      {open && <ErrorNote error={link.error} onRetry={() => link.refetch()} />}
      {open && link.data && <img src={link.data.url} alt={`${name}’s payment screenshot`} className="w-full rounded-xl" />}
    </div>
  );
}

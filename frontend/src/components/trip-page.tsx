"use client";

import type { Trip } from "@tripmate/shared";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { useTrip } from "@/lib/api";
import { Guard } from "./guard";
import { BackLink, ErrorNote, Loading } from "./ui";

/** Loads the trip in the address, for people who are logged in, and passes it on. */
export function TripPage({ children }: { children: (trip: Trip) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Guard>
      <Load id={id}>{children}</Load>
    </Guard>
  );
}

function Load({ id, children }: { id: string; children: (trip: Trip) => ReactNode }) {
  const { data: trip, error, refetch } = useTrip(id);
  if (trip) return children(trip);
  if (!error) return <Loading />;
  return (
    <div className="flex flex-col gap-4 px-5 pt-6">
      <BackLink href="/" label="Back to my trips" />
      <ErrorNote error={error} onRetry={() => refetch()} />
    </div>
  );
}

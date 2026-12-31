"use client";

import type { TripDetail } from "@tripmate/shared";
import { useParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { useTrip } from "@/lib/api";
import { Guard } from "./guard";
import { Back, ErrorNote, Loading, screenStyles } from "./ui";

/** Loads the trip in the address, for people who are logged in, and passes it on. */
export function TripPage({ children }: { children: (trip: TripDetail) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Guard>
      <Suspense fallback={<Loading />}>
        <Load id={id}>{children}</Load>
      </Suspense>
    </Guard>
  );
}

function Load({ id, children }: { id: string; children: (trip: TripDetail) => ReactNode }) {
  const { data: trip, error, refetch } = useTrip(id);
  if (trip) return children(trip);
  if (!error) return <Loading />;
  return (
    <div className={screenStyles}>
      <Back to="/" label="Back to my trips" />
      <ErrorNote error={error} onRetry={() => refetch()} />
    </div>
  );
}

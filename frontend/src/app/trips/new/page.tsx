"use client";

import { useRouter } from "next/navigation";
import { Guard } from "@/components/guard";
import { TripForm } from "@/components/trip-form";
import { BackLink } from "@/components/ui";
import { useSaveTrip } from "@/lib/api";

export default function NewTripPage() {
  return (
    <Guard>
      <NewTrip />
    </Guard>
  );
}

function NewTrip() {
  const router = useRouter();
  const save = useSaveTrip();
  return (
    <div className="flex flex-col gap-5 px-5 pt-6 pb-10">
      <BackLink href="/" label="Back to my trips" />
      <h1 className="text-[28px] font-bold tracking-tight">Add a trip</h1>
      <div className="rounded-2xl border-2 border-brand p-4">
        <h2 className="font-bold">Start blank</h2>
        <p className="text-sm text-muted">Just a place and dates</p>
      </div>
      <TripForm
        submitLabel="Add trip"
        busy={save.isPending || save.isSuccess}
        error={save.error}
        onSubmit={(input) => save.mutate(input, { onSuccess: (trip) => router.replace(`/trips/${trip.id}`) })}
      />
    </div>
  );
}

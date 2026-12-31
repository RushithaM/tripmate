"use client";

import { useRouter } from "next/navigation";
import { Guard } from "@/components/guard";
import { TripForm } from "@/components/trip-form";
import { BackLink, Title } from "@/components/ui";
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
      <Title>Add a trip</Title>
      <div className="rounded-3xl border-2 border-brand bg-white p-4">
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

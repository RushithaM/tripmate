"use client";

import { useRouter } from "next/navigation";
import { Guard } from "@/components/guard";
import { TripForm } from "@/components/trip-form";
import { FormScreen } from "@/components/ui";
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
    <FormScreen to="/" back="My trips" title="Add trip">
      <TripForm busy={save.isPending || save.isSuccess} error={save.error} onSubmit={(input) => save.mutate(input, { onSuccess: (trip) => router.replace(`/trips/${trip.id}`) })} />
    </FormScreen>
  );
}

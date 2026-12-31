"use client";

import { useRouter } from "next/navigation";
import { Guard } from "@/components/guard";
import { TripForm } from "@/components/trip-form";
import { Back, Headline, icons, screenStyles } from "@/components/ui";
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
    <div className={`${screenStyles} pb-8`}>
      <Back to="/" label="Back to my trips" />
      <Headline icon={icons.case} label="New trip" note="A place is enough to start. Dates can wait.">
        Where are you <em>going</em> next?
      </Headline>
      <TripForm busy={save.isPending || save.isSuccess} error={save.error} onSubmit={(input) => save.mutate(input, { onSuccess: (trip) => router.replace(`/trips/${trip.id}`) })} />
    </div>
  );
}

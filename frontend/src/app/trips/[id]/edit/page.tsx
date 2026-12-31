"use client";

import type { Trip } from "@tripmate/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { artOfCover, EditPhoto, PhotoCredits } from "@/components/picture";
import { TripForm } from "@/components/trip-form";
import { TripPage } from "@/components/trip-page";
import { Back, Button, Headline, screenStyles, Sureness } from "@/components/ui";
import { useDeleteTrip, useSaveTrip } from "@/lib/api";

export default function EditTripPage() {
  return <TripPage>{(trip) => <EditTrip trip={trip} />}</TripPage>;
}

function EditTrip({ trip }: { trip: Trip }) {
  const router = useRouter();
  const save = useSaveTrip(trip.id);
  const remove = useDeleteTrip(trip.id);
  const [confirming, setConfirming] = useState(false);
  const plan = `/trips/${trip.id}`;

  return (
    <div className={`${screenStyles} pb-8`}>
      <Back to={plan} label="Back to the trip" />
      <EditPhoto tripId={trip.id} stopId={null} name={trip.place} photo={trip.photo} shown={trip.photo} art={artOfCover(trip.cover)} className="h-47.5" />
      <Headline>
        Change your <em>{trip.place}</em> trip
      </Headline>
      <TripForm trip={trip} busy={save.isPending} error={save.error} onSubmit={(input) => save.mutate(input, { onSuccess: () => router.replace(plan) })} />
      {confirming ? (
        <Sureness
          question={`Delete ${trip.place} and its whole plan, costs and documents? This can’t be undone.`}
          error={remove.error}
          yes="Delete trip"
          busy={remove.isPending}
          onYes={() => remove.mutate(undefined, { onSuccess: () => router.replace("/") })}
          onNo={() => setConfirming(false)}
        />
      ) : (
        <Button look="dangerText" onClick={() => setConfirming(true)}>
          Delete trip
        </Button>
      )}
      <PhotoCredits items={[{ name: trip.place, photo: trip.photo }]} />
    </div>
  );
}

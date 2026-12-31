"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { TripForm } from "@/components/trip-form";
import { BackLink, Button, ErrorNote, Loading } from "@/components/ui";
import { useDeleteTrip, useSaveTrip, useTrip } from "@/lib/api";

export default function EditTripPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Guard>
      <EditTrip id={id} />
    </Guard>
  );
}

function EditTrip({ id }: { id: string }) {
  const router = useRouter();
  const { data: trip, error } = useTrip(id);
  const save = useSaveTrip(id);
  const remove = useDeleteTrip(id);
  const [confirming, setConfirming] = useState(false);

  if (!trip) return error ? <div className="p-5"><BackLink href="/" /><ErrorNote error={error} /></div> : <Loading />;

  return (
    <div className="flex flex-col gap-5 px-5 pt-6 pb-10">
      <BackLink href={`/trips/${id}`} label="Back to the trip" />
      <h1 className="text-[28px] font-bold tracking-tight">Edit trip</h1>
      <TripForm
        trip={trip}
        submitLabel="Save changes"
        busy={save.isPending}
        error={save.error}
        onSubmit={(input) => save.mutate(input, { onSuccess: () => router.replace(`/trips/${id}`) })}
      />
      <section className="mt-4 flex flex-col gap-3 border-t border-line pt-6">
        {confirming ? (
          <>
            <p className="font-semibold">Delete {trip.place} and its whole plan? This can’t be undone.</p>
            <ErrorNote error={remove.error} />
            <div className="grid grid-cols-2 gap-3">
              <Button look="danger" disabled={remove.isPending} onClick={() => remove.mutate(undefined, { onSuccess: () => router.replace("/") })}>
                Delete trip
              </Button>
              <Button look="outline" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </div>
          </>
        ) : (
          <Button look="danger" onClick={() => setConfirming(true)}>
            Delete trip
          </Button>
        )}
      </section>
    </div>
  );
}

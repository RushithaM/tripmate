"use client";

import type { Stop, StopInput, StopPatch, Trip, TripDetail, TripInput } from "@tripmate/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getToken, useSession } from "./session";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "You seem to be offline. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "Something went wrong. Try again.");
  return data as T;
}

const tripKey = (id: string) => ["trip", id] as const;

export function useTrips() {
  const { status } = useSession();
  return useQuery({
    queryKey: ["trips"],
    queryFn: () => request<Trip[]>("GET", "/trips"),
    enabled: status === "in",
  });
}

export function useTrip(id: string) {
  const { status } = useSession();
  return useQuery({
    queryKey: tripKey(id),
    queryFn: () => request<TripDetail>("GET", `/trips/${encodeURIComponent(id)}`),
    enabled: status === "in",
  });
}

export function useSaveTrip(id?: string) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (input: TripInput) =>
      id ? request<Trip>("PUT", `/trips/${id}`, input) : request<Trip>("POST", "/trips", input),
    onSuccess: async (trip) => {
      await Promise.all([
        queries.invalidateQueries({ queryKey: ["trips"] }),
        queries.invalidateQueries({ queryKey: tripKey(trip.id) }),
      ]);
    },
  });
}

export function useDeleteTrip(id: string) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: () => request<void>("DELETE", `/trips/${id}`),
    onSuccess: () => {
      return queries.invalidateQueries({ queryKey: ["trips"] });
    },
  });
}

export function useStops(tripId: string) {
  const queries = useQueryClient();
  const queryKey = tripKey(tripId);
  const refresh = () => queries.invalidateQueries({ queryKey });

  const add = useMutation({
    mutationFn: (input: StopInput) => request<Stop>("POST", `/trips/${tripId}/stops`, input),
    onSuccess: refresh,
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: StopPatch }) =>
      request<Stop>("PATCH", `/trips/${tripId}/stops/${id}`, patch),
    // Show the change at once, and undo it if the server says no.
    onMutate: async ({ id, patch }) => {
      await queries.cancelQueries({ queryKey });
      const before = queries.getQueryData<TripDetail>(queryKey);
      queries.setQueryData<TripDetail>(
        queryKey,
        (trip) => trip && { ...trip, stops: trip.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)) },
      );
      return { before };
    },
    onError: (_error, _vars, context) => queries.setQueryData(queryKey, context?.before),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => request<void>("DELETE", `/trips/${tripId}/stops/${id}`),
    onSuccess: refresh,
  });

  return { add, update, remove };
}

"use client";

import type { CostInput, DocumentInput, Documents, Invite, JoinInput, Me, Money, People, Photo, PhotoInput, Reminder, ReminderInput, Stop, StopInput, StopPatch, Task, TaskInput, Trip, TripDetail, TripInput, Upload } from "@tripmate/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { sendFile } from "./files";
import { getToken, useSession } from "./session";
import { lookUpPhotos } from "./wikipedia";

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

/** The organiser's name and UPI ID. */
export function useMe() {
  const { status } = useSession();
  const queries = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => request<Me>("GET", "/me"), enabled: status === "in" });
  const refresh = () => Promise.all([queries.invalidateQueries({ queryKey: ["me"] }), queries.invalidateQueries({ queryKey: ["money"] })]);
  return {
    me,
    saveName: useMutation({ mutationFn: (name: string) => request<void>("PUT", "/me/name", { name }), onSuccess: refresh }),
    saveUpi: useMutation({ mutationFn: (upiId: string | null) => request<void>("PUT", "/me/upi", { upiId }), onSuccess: refresh }),
  };
}

export function useTrip(id: string | undefined) {
  const { status } = useSession();
  return useQuery({
    queryKey: tripKey(id ?? ""),
    queryFn: () => request<TripDetail>("GET", `/trips/${encodeURIComponent(id!)}`),
    enabled: status === "in" && !!id,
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

const savePhoto = (tripId: string, stopId: string | null, input: PhotoInput) =>
  request<void>("PUT", `/trips/${tripId}${stopId ? `/stops/${stopId}` : ""}/photo`, input);

export function useRemovePhoto(tripId: string, stopId: string | null) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => savePhoto(tripId, stopId, { name, photo: null }),
    onSuccess: () =>
      Promise.all([
        queries.invalidateQueries({ queryKey: ["trips"] }),
        queries.invalidateQueries({ queryKey: tripKey(tripId) }),
      ]),
  });
}

// One search at a time. After a failure, wait for the next visit instead of asking again and again.
let searching = false;
let searchFailed = false;

/** Finds photos for places that were never looked up, and saves them so nobody looks twice. */
export function useFindPhotos(trips: (Trip & { stops?: Stop[] })[] | undefined) {
  const queries = useQueryClient();
  useEffect(() => {
    const todo = trips?.filter((t) => !t.photoChecked || t.stops?.some((s) => !s.photoChecked)) ?? [];
    if (searching || searchFailed || todo.length === 0) return;
    searching = true;
    void (async () => {
      try {
        for (const trip of todo) {
          const stops = trip.stops?.filter((s) => !s.photoChecked) ?? [];
          const found = await lookUpPhotos(trip.place, stops.map((s) => s.name));
          const save = (stopId: string | null, name: string, photo: Photo | null) => savePhoto(trip.id, stopId, { name, photo });
          await Promise.all([
            trip.photoChecked ? undefined : save(null, trip.place, found.cover),
            ...stops.map((s, i) => save(s.id, s.name, found.stops[i] ?? null)),
          ]);
        }
      } catch (error) {
        searchFailed = true;
        console.warn("Couldn't look for photos", error);
      } finally {
        searching = false;
        // Also starts the next search, if a place was added meanwhile.
        await Promise.all([
          queries.invalidateQueries({ queryKey: ["trips"] }),
          queries.invalidateQueries({ queryKey: ["trip"] }),
        ]);
      }
    })();
  }, [trips, queries]);
}

const peopleKey = (tripId: string) => ["people", tripId] as const;

export function usePeople(tripId: string) {
  const { status } = useSession();
  return useQuery({
    queryKey: peopleKey(tripId),
    queryFn: () => request<People>("GET", `/trips/${encodeURIComponent(tripId)}/people`),
    enabled: status === "in",
  });
}

export function usePeopleActions(tripId: string) {
  const queries = useQueryClient();
  const action = <T>(mutationFn: (value: T) => Promise<unknown>) => ({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queries.invalidateQueries({ queryKey: peopleKey(tripId) }),
        queries.invalidateQueries({ queryKey: tripKey(tripId) }),
        queries.invalidateQueries({ queryKey: ["trips"] }),
      ]),
  });
  return {
    share: useMutation(action<void>(() => request("POST", `/trips/${tripId}/share`))),
    cancelLink: useMutation(action<void>(() => request("DELETE", `/trips/${tripId}/share`))),
    approve: useMutation(action<string>((id) => request("POST", `/trips/${tripId}/members/${id}/approve`))),
    remove: useMutation(action<string>((id) => request("DELETE", `/trips/${tripId}/members/${id}`))),
  };
}

/** A friend's view of the trip. No login: a cookie remembers them. */
export function useInvite(token: string) {
  const queries = useQueryClient();
  const queryKey = ["invite", token];
  const path = `/join/${encodeURIComponent(token)}`;
  const invite = useQuery({ queryKey, queryFn: () => request<Invite>("GET", path) });
  const answer = useMutation({
    mutationFn: (input: JoinInput) => request<void>("PUT", path, input),
    onSuccess: () => queries.invalidateQueries({ queryKey }),
  });
  const pay = useMutation({
    mutationFn: async ({ costId, paid, screenshot }: { costId: string; paid: boolean; screenshot?: File | null }) => {
      const costPath = `${path}/costs/${costId}`;
      const screenshotId = screenshot ? await sendFile(screenshot, () => request<Upload>("POST", `${costPath}/screenshot`)) : undefined;
      await request<void>("PUT", costPath, { paid, screenshotId });
    },
    onSettled: () => queries.invalidateQueries({ queryKey }),
  });
  const finishTask = useMutation({
    mutationFn: ({ taskId, done }: { taskId: string; done: boolean }) => request<void>("PUT", `${path}/tasks/${taskId}`, { done }),
    onSettled: () => queries.invalidateQueries({ queryKey }),
  });
  const setId = useMutation({
    mutationFn: (ready: boolean) => request<void>("PUT", `${path}/id`, { ready }),
    onSettled: () => queries.invalidateQueries({ queryKey }),
  });
  return { invite, answer, pay, finishTask, setId };
}

const moneyKey = (tripId: string) => ["money", tripId] as const;
const tasksKey = (tripId: string) => ["tasks", tripId] as const;
const remindersKey = (tripId: string) => ["reminders", tripId] as const;

export function useMoney(tripId: string) {
  const { status } = useSession();
  return useQuery({
    queryKey: moneyKey(tripId),
    queryFn: () => request<Money>("GET", `/trips/${encodeURIComponent(tripId)}/money`),
    enabled: status === "in",
  });
}

export function useMoneyActions(tripId: string) {
  const queries = useQueryClient();
  const refresh = () =>
    Promise.all([
      queries.invalidateQueries({ queryKey: moneyKey(tripId) }),
      queries.invalidateQueries({ queryKey: tripKey(tripId) }),
      queries.invalidateQueries({ queryKey: ["trips"] }),
    ]);
  const action = <T>(mutationFn: (value: T) => Promise<unknown>) => ({ mutationFn, onSuccess: refresh });
  return {
    saveCost: useMutation(
      action<{ id?: string; input: CostInput }>(({ id, input }) =>
        id ? request("PUT", `/trips/${tripId}/costs/${id}`, input) : request("POST", `/trips/${tripId}/costs`, input),
      ),
    ),
    removeCost: useMutation({
      mutationFn: (id: string) => request<void>("DELETE", `/trips/${tripId}/costs/${id}`),
      // Not awaited, so the cost's own page can leave before the cost disappears from the list.
      onSuccess: () => void refresh(),
    }),
    setPaid: useMutation(
      action<{ costId: string; memberId: string; paid: boolean }>(({ costId, memberId, paid }) =>
        request("PUT", `/trips/${tripId}/costs/${costId}/payments/${memberId}`, { paid }),
      ),
    ),
  };
}

export function useTasks(tripId: string) {
  const { status } = useSession();
  return useQuery({
    queryKey: tasksKey(tripId),
    queryFn: () => request<Task[]>("GET", `/trips/${encodeURIComponent(tripId)}/tasks`),
    enabled: status === "in",
  });
}

export function useTaskActions(tripId: string) {
  const queries = useQueryClient();
  const refresh = () => queries.invalidateQueries({ queryKey: tasksKey(tripId) });
  return {
    add: useMutation({ mutationFn: (input: TaskInput) => request<void>("POST", `/trips/${tripId}/tasks`, input), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: Partial<TaskInput> & { done?: boolean } }) =>
        request<void>("PATCH", `/trips/${tripId}/tasks/${id}`, patch),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => request<void>("DELETE", `/trips/${tripId}/tasks/${id}`), onSuccess: refresh }),
  };
}

export function useReminders(tripId: string) {
  const { status } = useSession();
  const queries = useQueryClient();
  const queryKey = remindersKey(tripId);
  const list = useQuery({
    queryKey,
    queryFn: () => request<Reminder[]>("GET", `/trips/${encodeURIComponent(tripId)}/reminders`),
    enabled: status === "in",
  });
  const note = useMutation({
    mutationFn: (input: ReminderInput) => request<void>("POST", `/trips/${tripId}/reminders`, input),
    onSuccess: () => queries.invalidateQueries({ queryKey }),
  });
  return { list, note };
}

type FileLink = { url: string };
export const documentUrl = (tripId: string, id: string) => request<FileLink>("GET", `/trips/${tripId}/documents/${id}/file`);
export const sharedDocumentUrl = (token: string, id: string) => request<FileLink>("GET", `/join/${encodeURIComponent(token)}/documents/${id}/file`);
export const screenshotUrl = (tripId: string, costId: string, memberId: string) =>
  request<FileLink>("GET", `/trips/${tripId}/costs/${costId}/payments/${memberId}/screenshot`);

const documentsKey = (tripId: string) => ["documents", tripId] as const;

export function useDocuments(tripId: string) {
  const { status } = useSession();
  return useQuery({
    queryKey: documentsKey(tripId),
    queryFn: () => request<Documents>("GET", `/trips/${encodeURIComponent(tripId)}/documents`),
    enabled: status === "in",
  });
}

export function useDocumentActions(tripId: string) {
  const queries = useQueryClient();
  const refresh = () => queries.invalidateQueries({ queryKey: documentsKey(tripId) });
  const path = `/trips/${tripId}/documents`;
  return {
    save: useMutation({
      mutationFn: async ({ id, file, input }: { id?: string; file: File | null; input: Omit<DocumentInput, "fileId"> }) => {
        const fileId = file ? await sendFile(file, () => request<Upload>("POST", `/trips/${tripId}/uploads`)) : undefined;
        return id ? request("PATCH", `${path}/${id}`, { ...input, fileId }) : request("POST", path, { ...input, fileId });
      },
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => request<void>("DELETE", `${path}/${id}`),
      onSuccess: () => void refresh(), // not awaited, so the open document can close first
    }),
    setId: useMutation({
      mutationFn: (input: { memberId: string | null; ready: boolean }) => request<void>("PUT", `/trips/${tripId}/ids`, input),
      onSuccess: refresh,
    }),
  };
}

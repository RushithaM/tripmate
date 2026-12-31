"use client";

import { type Document, type DocumentInput, documentInput, type DocumentKind, type Documents, type Member, type Trip } from "@tripmate/shared";
import { type FormEvent, Suspense, useMemo, useState } from "react";
import { DocumentList, DocumentView, kinds, type Source, useOpenDocument, useSavedDocuments } from "@/components/documents";
import { FilePicker } from "@/components/file-picker";
import { TripHeader } from "@/components/trip-header";
import { TripPage } from "@/components/trip-page";
import { Button, ErrorNote, Field, Heading, Icon, icons, inputStyles, Loading, TickBox } from "@/components/ui";
import { documentUrl, useDocumentActions, useDocuments, usePeople } from "@/lib/api";

export default function DocumentsPage() {
  return (
    <TripPage>
      {(trip) => (
        <Suspense fallback={<Loading />}>
          <Load trip={trip} />
        </Suspense>
      )}
    </TripPage>
  );
}

type Actions = ReturnType<typeof useDocumentActions>;

function Load({ trip }: { trip: Trip }) {
  const { data, error, refetch } = useDocuments(trip.id);
  const people = usePeople(trip.id).data?.members ?? [];
  const actions = useDocumentActions(trip.id);
  const source = useMemo<Source>(() => ({ scope: trip.id, getUrl: (id) => documentUrl(trip.id, id) }), [trip.id]);
  const saved = useSavedDocuments(source, data?.documents);
  const viewer = useOpenDocument();
  const [adding, setAdding] = useState(false);

  if (!data) return error ? <ErrorNote error={error} onRetry={() => refetch()} /> : <Loading />;
  const friends = people.filter((m) => m.approved);
  const access = (d: Document) => accessLabel(d.access, friends);
  const opened = data.documents.find((d) => d.id === viewer.id);
  if (opened) {
    return (
      <DocumentView document={opened} source={source} onBack={viewer.close}>
        <Manage document={opened} friends={friends} access={access(opened)} saved={saved.includes(opened.fileId)} actions={actions} onDeleted={viewer.close} />
      </DocumentView>
    );
  }

  return (
    <div>
      <TripHeader trip={trip} tab="documents" />
      <div className="flex flex-col gap-7 px-5 pt-6 pb-10">
        {data.documents.length === 0 && !adding && <p className="text-muted">Keep tickets and hotel bookings here. They’re saved on this phone, so they open without internet.</p>}
        <DocumentList documents={data.documents} saved={saved} detail={access} onOpen={viewer.open} />
        {adding ? (
          <AddDocument friends={friends} actions={actions} onClose={() => setAdding(false)} />
        ) : (
          <Button
            onClick={() => {
              actions.save.reset();
              setAdding(true);
            }}
          >
            <Icon path={icons.plus} size={18} weight={2.5} />
            Add a document
          </Button>
        )}
        <Ids ids={data.ids} actions={actions} />
      </div>
    </div>
  );
}

const accessLabel = (access: string, friends: Member[]) =>
  access === "everyone" ? "Everyone going" : access === "organiser" ? "Only you" : `You and ${friends.find((m) => m.id === access)?.name ?? "one friend"}`;

function Ids({ ids, actions }: { ids: Documents["ids"]; actions: Actions }) {
  const ready = ids.filter((p) => p.ready).length;
  return (
    <section className="flex flex-col gap-3">
      <div>
        <Heading>ID cards</Heading>
        <p className="mt-0.5 text-sm text-muted">
          {ready} of {ids.length} ready. Just a tick, so nobody’s ID is uploaded.
        </p>
      </div>
      <ErrorNote error={actions.setId.error} />
      <ul className="rounded-2xl bg-white p-2 shadow-card">
        {ids.map(({ memberId, name, ready }) => (
          <li key={memberId ?? "you"} className="flex items-center gap-2">
            <TickBox done={ready} label={`${name ?? "You"}, ID ready`} onChange={(value) => actions.setId.mutate({ memberId, ready: value })} />
            <span className="min-w-0 flex-1 font-semibold break-words">{name ?? "You"}</span>
            <span className="pr-2 text-sm text-muted">{ready ? "Has ID ready" : "Not yet"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DetailFields({ value, friends, onChange }: { value: Details; friends: Member[]; onChange: (value: Details) => void }) {
  return (
    <>
      <Field label="Name">
        <input value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} maxLength={80} placeholder="Train to Goa" className={inputStyles} />
      </Field>
      <Field label="What is it?">
        <select value={value.kind} onChange={(e) => onChange({ ...value, kind: e.target.value as DocumentKind })} className={inputStyles}>
          {kinds.map(({ kind, option }) => (
            <option key={kind} value={kind}>
              {option}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Who can open it?" hint={value.access === "everyone" ? "Friends you’ve approved who are going." : undefined}>
        <select value={value.access} onChange={(e) => onChange({ ...value, access: e.target.value })} className={inputStyles}>
          <option value="everyone">Everyone going</option>
          <option value="organiser">Only you</option>
          {friends.map((m) => (
            <option key={m.id} value={m.id}>
              You and {m.name}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
type Details = Omit<DocumentInput, "fileId">;
const details = documentInput.omit({ fileId: true });

function AddDocument({ friends, actions, onClose }: { friends: Member[]; actions: Actions; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [value, setValue] = useState<Details>({ name: "", kind: "travel", access: "everyone" });
  const [problem, setProblem] = useState<string | null>(null);
  const { save } = actions;

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = details.safeParse(value);
    setProblem(!file ? "Choose a photo or PDF first" : result.success ? null : result.error.issues[0]!.message);
    if (file && result.success) save.mutate({ file, input: result.data }, { onSuccess: onClose });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <Heading>Add a document</Heading>
      <FilePicker label="Choose a photo or PDF" file={file} onChoose={setFile} />
      <DetailFields value={value} friends={friends} onChange={setValue} />
      <ErrorNote error={problem ?? save.error} />
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        <Button look="outline" disabled={save.isPending} onClick={onClose}>
          Cancel
        </Button>
      </div>
      <p className="text-sm text-muted">It’s stored privately until you delete it or the trip.</p>
    </form>
  );
}

function Manage({ document, friends, access, saved, actions, onDeleted }: { document: Document; friends: Member[]; access: string; saved: boolean; actions: Actions; onDeleted: () => void }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [value, setValue] = useState<Details>(document);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { save, remove } = actions;
  const show = (next: typeof mode) => {
    save.reset();
    remove.reset();
    setProblem(null);
    setFile(null);
    setValue({ name: document.name, kind: document.kind, access: document.access });
    setMode(next);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = details.safeParse(value);
    setProblem(result.success ? null : result.error.issues[0]!.message);
    if (result.success) save.mutate({ id: document.id, file, input: result.data }, { onSuccess: () => setMode("view") });
  }

  if (mode === "edit") {
    return (
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
        <DetailFields value={value} friends={friends} onChange={setValue} />
        <FilePicker label="Replace the file" file={file} onChoose={setFile} />
        <ErrorNote error={problem ?? save.error} />
        <div className="grid grid-cols-2 gap-3">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
          <Button look="outline" disabled={save.isPending} onClick={() => show("view")}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }
  return (
    <>
      <dl className="text-[15px]">
        {[
          ["Who can open it", access],
          ["On this phone", saved ? "Saved, opens without internet" : "Not saved yet"],
        ].map(([label, text]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-line py-3">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 text-right font-semibold break-words">{text}</dd>
          </div>
        ))}
      </dl>
      {mode === "delete" ? (
        <div className="flex flex-col gap-3">
          <p className="font-semibold">Delete {document.name}? Nobody will be able to open it. This can’t be undone.</p>
          <ErrorNote error={remove.error} />
          <div className="grid grid-cols-2 gap-3">
            <Button look="danger" disabled={remove.isPending} onClick={() => remove.mutate(document.id, { onSuccess: onDeleted })}>
              Delete
            </Button>
            <Button look="outline" onClick={() => show("view")}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button look="text" onClick={() => show("edit")}>
            Edit or replace
          </Button>
          <Button look="text" onClick={() => show("delete")}>
            Delete
          </Button>
        </div>
      )}
    </>
  );
}

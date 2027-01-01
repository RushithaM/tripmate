"use client";

import { type Document, type DocumentInput, documentInput, type DocumentKind, type Documents, type Member, type Trip } from "@tripmate/shared";
import { type FormEvent, type ReactNode, useMemo, useState } from "react";
import { TripBar, TripTop } from "@/components/bottom-bar";
import { DocumentList, DocumentView, kinds, type Source, useSavedDocuments } from "@/components/documents";
import { FilePicker } from "@/components/file-picker";
import { TripPage } from "@/components/trip-page";
import {
  Back,
  Button,
  Columns,
  DetailRow,
  ErrorNote,
  Field,
  Filters,
  Headline,
  Heading,
  Icon,
  icons,
  inputStyles,
  listStyles,
  Loading,
  Pill,
  pageStyles,
  screenStyles,
  Select,
  Sure,
  Sureness,
  TickBox,
} from "@/components/ui";
import { documentUrl, useDocumentActions, useDocuments, usePeople } from "@/lib/api";
import { useView } from "@/lib/view";

export default function DocumentsPage() {
  return <TripPage>{(trip) => <DocumentsScreen trip={trip} />}</TripPage>;
}

type Actions = ReturnType<typeof useDocumentActions>;

function DocumentsScreen({ trip }: { trip: Trip }) {
  const { data, error, refetch } = useDocuments(trip.id);
  const people = usePeople(trip.id).data?.members ?? [];
  const actions = useDocumentActions(trip.id);
  const source = useMemo<Source>(() => ({ scope: trip.id, getUrl: (id) => documentUrl(trip.id, id) }), [trip.id]);
  const saved = useSavedDocuments(source, data?.documents);
  const view = useView();
  const [kind, setKind] = useState<DocumentKind | "all">("all");

  const friends = people.filter((m) => m.approved);
  const access = (d: Document) => accessLabel(d.access, friends);
  const add = () => {
    actions.save.reset();
    view.open("add");
  };
  if (view.get("add")) return <AddDocument friends={friends} actions={actions} onClose={() => view.close()} />;
  const opened = data?.documents.find((d) => d.id === view.get("doc"));
  if (opened) {
    return <OneDocument key={opened.id} document={opened} source={source} friends={friends} access={access(opened)} saved={saved.includes(opened.fileId)} actions={actions} onClose={() => view.close()} />;
  }

  const documents = data?.documents ?? [];
  const ready = documents.filter((d) => saved.includes(d.fileId)).length;
  const shown = documents.filter((d) => kind === "all" || d.kind === kind);
  return (
    <div className={`${pageStyles} pb-32`}>
      <TripTop trip={trip} />
      {data ? (
        <>
          {documents.length === 0 ? (
            <Headline icon={icons.file} label="Documents" note="Keep tickets and hotel bookings here. They’re saved on this device, so they open without internet.">
              Your tickets, <em>ready offline</em>
            </Headline>
          ) : (
            <Headline
              icon={icons.file}
              label="Documents"
              note={
                ready < documents.length
                  ? `${ready} of ${documents.length} saved on this device so far.`
                  : ready === 1
                    ? "It’s saved on this device."
                    : ready === 2
                      ? "Both are saved on this device."
                      : `All ${ready} are saved on this device.`
              }
              action={
                <Button icon={icons.plus} onClick={add}>
                  Add a document
                </Button>
              }
            >
              Your tickets, <em>{ready < documents.length ? "in one place" : "ready offline"}</em>
            </Headline>
          )}
          <Columns bottom={<Ids ids={data.ids} actions={actions} />}>
            {documents.length === 0 ? (
              <Button look="outline" icon={icons.plus} onClick={add}>
                Add a document
              </Button>
            ) : (
              <>
                <Filters
                  label="What kind"
                  value={kind}
                  onChange={setKind}
                  options={[{ value: "all", label: "All" }, ...kinds.map((k) => ({ value: k.kind, label: k.heading, icon: k.kind === "other" ? undefined : k.icon }))]}
                />
                {shown.length === 0 ? (
                  <p className="text-[15px] text-muted">Nothing of this kind yet.</p>
                ) : (
                  <DocumentList documents={shown} note={(d) => `${access(d)}${saved.includes(d.fileId) ? "" : ", not saved yet"}`} onOpen={(id) => view.open("doc", id)} />
                )}
              </>
            )}
          </Columns>
        </>
      ) : error ? (
        <ErrorNote error={error} onRetry={() => refetch()} />
      ) : (
        <Loading />
      )}
      <TripBar trip={trip} current="documents" plus={{ label: "Add a document", onClick: add }} />
    </div>
  );
}

const accessLabel = (access: string, friends: Member[]) =>
  access === "everyone" ? "Everyone going" : access === "organiser" ? "Only you" : `You and ${friends.find((m) => m.id === access)?.name ?? "one friend"}`;

function Ids({ ids, actions }: { ids: Documents["ids"]; actions: Actions }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <Heading>ID cards</Heading>
        <Pill look="due">
          {ids.filter((p) => p.ready).length} of {ids.length} ready
        </Pill>
      </div>
      <ErrorNote error={actions.setId.error} />
      <ul className={listStyles}>
        {ids.map(({ memberId, name, ready }) => (
          <li key={memberId ?? "you"} className="flex min-h-13.5 items-center gap-1.5">
            <TickBox done={ready} label={`${name ?? "You"}, ID ready`} onChange={(value) => actions.setId.mutate({ memberId, ready: value })} />
            <span className="min-w-0 flex-1 text-[15px] font-semibold break-words">{name ?? "You"}</span>
            <span className="text-[13px] text-muted">{ready ? "Has ID ready" : "Not yet"}</span>
          </li>
        ))}
      </ul>
      <Sure>Just a tick. Nobody’s ID is uploaded.</Sure>
    </section>
  );
}

type Details = Omit<DocumentInput, "fileId">;
const details = documentInput.omit({ fileId: true });

function DocumentForm({ value, file, friends, pickLabel, busy, error, submitLabel, onChange, onFile, onSubmit, children }: { value: Details; file: File | null; friends: Member[]; pickLabel: string; busy: boolean; error: Error | string | null; submitLabel: string; onChange: (value: Details) => void; onFile: (file: File) => void; onSubmit: (event: FormEvent) => void; children: ReactNode }) {
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5.5">
      <fieldset>
        <legend className="sr-only">What is it?</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {kinds.map(({ kind, option, icon }) => (
            <label
              key={kind}
              className="flex h-26 min-w-0 cursor-pointer flex-col justify-between rounded-[22px] border border-line bg-white p-3.5 text-sm leading-tight font-semibold has-checked:border-label has-checked:bg-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-label"
            >
              <input type="radio" name="kind" value={kind} checked={value.kind === kind} onChange={() => onChange({ ...value, kind })} className="sr-only" />
              <Icon path={icon} size={24} />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      <FilePicker label={pickLabel} file={file} onChoose={onFile} />
      <Field label="Name">
        <input value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} maxLength={80} placeholder="Train to Goa" className={inputStyles} />
      </Field>
      <Field label="Who can open it?" hint={value.access === "everyone" ? "Friends you’ve approved who are going." : undefined}>
        <Select value={value.access} onChange={(e) => onChange({ ...value, access: e.target.value })}>
          <option value="everyone">Everyone going</option>
          <option value="organiser">Only you</option>
          {friends.map((m) => (
            <option key={m.id} value={m.id}>
              You and {m.name}
            </option>
          ))}
        </Select>
      </Field>
      <ErrorNote error={error} />
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : submitLabel}
      </Button>
      {children}
    </form>
  );
}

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
    <div className={`${screenStyles} pb-8`}>
      <Back to={onClose} label="Back to documents" />
      <Headline icon={icons.file} label="New document">
        What are you <em>saving</em>?
      </Headline>
      <DocumentForm value={value} file={file} friends={friends} pickLabel="Choose a photo or PDF" busy={save.isPending} error={problem ?? save.error} submitLabel="Save document" onChange={setValue} onFile={setFile} onSubmit={submit}>
        <Sure>It’s stored privately until you delete it or the trip.</Sure>
      </DocumentForm>
    </div>
  );
}

function OneDocument({ document, source, friends, access, saved, actions, onClose }: { document: Document; source: Source; friends: Member[]; access: string; saved: boolean; actions: Actions; onClose: () => void }) {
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
    if (next === "edit") window.scrollTo(0, 0);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = details.safeParse(value);
    setProblem(result.success ? null : result.error.issues[0]!.message);
    if (result.success) save.mutate({ id: document.id, file, input: result.data }, { onSuccess: () => setMode("view") });
  }

  if (mode === "edit") {
    return (
      <div className={`${screenStyles} pb-8`}>
        <Back to={() => show("view")} label="Back to the document" />
        <Headline icon={icons.file} label="Document">
          Change <em>{document.name}</em>
        </Headline>
        <DocumentForm value={value} file={file} friends={friends} pickLabel="Replace the file" busy={save.isPending} error={problem ?? save.error} submitLabel="Save changes" onChange={setValue} onFile={setFile} onSubmit={submit}>
          <Button look="text" disabled={save.isPending} onClick={() => show("view")}>
            Cancel
          </Button>
        </DocumentForm>
      </div>
    );
  }
  return (
    <DocumentView document={document} source={source} onBack={onClose}>
      <div className={listStyles}>
        <DetailRow icon={icons.people} name="Who can open it">
          {access}
        </DetailRow>
        <DetailRow icon={icons.save} name="On this device">
          {saved ? "Saved, opens without internet" : "Not saved yet"}
        </DetailRow>
      </div>
      {mode === "delete" ? (
        <Sureness
          question={`Delete ${document.name}? Nobody will be able to open it. This can’t be undone.`}
          error={remove.error}
          yes="Delete"
          busy={remove.isPending}
          onYes={() => remove.mutate(document.id, { onSuccess: onClose })}
          onNo={() => show("view")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <Button look="text" onClick={() => show("edit")}>
            Edit
          </Button>
          <Button look="dangerText" onClick={() => show("delete")}>
            Delete
          </Button>
        </div>
      )}
    </DocumentView>
  );
}

"use client";

import type { Document, DocumentKind } from "@tripmate/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isSaved, keepOnly, loadFile } from "@/lib/files";
import { drawPage, openPdf, savePdfReader } from "@/lib/pdf";
import { iconOfThing } from "./picture";
import { Button, cardStyles, Columns, ErrorNote, Headline, Icon, icons, pageStyles, Pill, rowsStyles, rowStyles, RowIcon, SubTop } from "./ui";

export const kinds: { kind: DocumentKind; heading: string; option: string; icon: string }[] = [
  { kind: "travel", heading: "Travel", option: "Travel ticket", icon: icons.train },
  { kind: "stay", heading: "Stay", option: "Hotel or stay", icon: icons.bed },
  { kind: "other", heading: "Other", option: "Something else", icon: icons.file },
];

/** Where a list of documents comes from: one of the organiser's trips, or a friend's invite. */
export type Source = { scope: string; getUrl: (documentId: string) => Promise<{ url: string }> };

/** Saves every listed document on this phone, one at a time, and says which ones are saved. */
export function useSavedDocuments({ scope, getUrl }: Source, documents: Document[] | undefined) {
  const [saved, setSaved] = useState<string[]>([]);
  const list = documents?.map((d) => `${d.id} ${d.fileId} ${d.type}`).join();
  useEffect(() => {
    if (!documents) return;
    let stop = false;
    (async () => {
      await keepOnly(scope, documents.map((d) => d.fileId));
      for (const { id, fileId } of documents) {
        if (stop) return;
        await loadFile(scope, fileId, () => getUrl(id)).catch(() => {});
        if (await isSaved(scope, fileId)) setSaved((all) => [...new Set([...all, fileId])]);
      }
      if (documents.some((d) => d.type === "application/pdf")) await savePdfReader();
    })().catch(() => {});
    return () => {
      stop = true;
    };
    // The list only changes when a document does.
  }, [scope, list]);
  return saved;
}

export function DocumentList({ documents, note, saved, onOpen }: { documents: Document[]; note: (document: Document) => string; saved: string[]; onOpen: (id: string) => void }) {
  return (
    <ul className={rowsStyles}>
      {documents.map((d) => (
        <li key={d.id} className={rowStyles}>
          <button type="button" onClick={() => onOpen(d.id)} className="flex min-h-18 w-full cursor-pointer items-center gap-4 py-2.5 text-left hover:text-teal-ink">
            <RowIcon path={iconOfThing(d.name, kindOf(d).icon)} />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] leading-snug font-bold break-words">{d.name}</span>
              <span className="block text-sm text-muted">
                <span className="max-lg:hidden">{kindOf(d).heading} • </span>
                {note(d)}
              </span>
            </span>
            {saved.includes(d.fileId) && (
              <span className="max-lg:hidden">
                <Pill look="good" icon={icons.check}>
                  Available offline
                </Pill>
              </span>
            )}
            <span className="flex flex-col items-center text-[11px] font-bold">
              <Icon path={d.type === "application/pdf" ? icons.file : icons.image} />
              {d.type === "application/pdf" ? "PDF" : "Photo"}
            </span>
            <Icon path={icons.next} size={17} weight={2} />
          </button>
        </li>
      ))}
    </ul>
  );
}
const kindOf = (document: Document) => kinds.find((k) => k.kind === document.kind)!;

export function DocumentView({ document, source, onBack, children }: { document: Document; source: Source; onBack: () => void; children?: ReactNode }) {
  const file = useQuery({
    queryKey: ["file", source.scope, document.fileId],
    queryFn: () => loadFile(source.scope, document.fileId, () => source.getUrl(document.id)),
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  });
  return (
    <div className={`${pageStyles} pb-8`}>
      <SubTop to={onBack} label="Back to documents" />
      <Headline note={kindOf(document).option}>{document.name}</Headline>
      <Columns
        bottom={
          <>
            {file.data && <ShareFile file={file.data} name={document.name} />}
            {children}
          </>
        }
      >
      {file.data ? (
        <FilePreview key={document.fileId} file={file.data} name={document.name} />
      ) : file.error ? (
        <ErrorNote error={file.error} onRetry={() => file.refetch()} />
      ) : (
        <Opening />
      )}
      </Columns>
    </div>
  );
}

const Opening = () => (
  <p role="status" className={`py-32 text-center text-sm text-muted ${cardStyles}`}>
    Opening…
  </p>
);

const frame = "h-auto w-full rounded-2xl border border-line bg-white shadow-card";

function FilePreview({ file, name }: { file: Blob; name: string }) {
  const url = useObjectUrl(file);
  if (file.type === "application/pdf") return <Pdf file={file} name={name} />;
  return url && <img src={url} alt={name} className={frame} />;
}

function useObjectUrl(file: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url;
}

/** Phones run out of memory on very long PDFs, and tickets are short. */
const MAX_PAGES = 20;

function Pdf({ file, name }: { file: Blob; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [hidden, setHidden] = useState(0);

  useEffect(() => {
    let stop = false;
    const opened = openPdf(file);
    (async () => {
      const doc = await opened;
      for (let page = 1; page <= Math.min(doc.numPages, MAX_PAGES); page++) {
        const canvas = window.document.createElement("canvas");
        canvas.className = frame;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `${name}, page ${page} of ${doc.numPages}`);
        await drawPage(doc, page, canvas);
        if (stop) return;
        box.current?.append(canvas);
        setState("ready");
      }
      setHidden(Math.max(0, doc.numPages - MAX_PAGES));
    })().catch(() => !stop && setState("failed"));
    return () => {
      stop = true;
      box.current?.replaceChildren();
      opened.then((doc) => doc.loadingTask.destroy()).catch(() => {});
    };
  }, [file, name]);

  return (
    <>
      {state === "loading" && <Opening />}
      {state === "failed" && <ErrorNote error="This PDF can’t be shown here. It may have a password. Use the button below to open it in another app." />}
      <div ref={box} className="flex flex-col gap-3" />
      {hidden > 0 && <p className="text-sm text-muted">{hidden} more pages. Use the button below to see them all.</p>}
    </>
  );
}

/** Opens the phone's share sheet, to print the file or open it in another app. Computers download it. */
function ShareFile({ file, name }: { file: Blob; name: string }) {
  const url = useObjectUrl(file);
  const ending = file.type === "application/pdf" ? "pdf" : file.type.replace("image/", "").replace("jpeg", "jpg");
  const fileName = `${name.replace(/[\\/:*?"<>|]/g, " ").trim()}.${ending}`;
  const share = { files: [new File([file], fileName, { type: file.type })] };
  async function send() {
    if (navigator.canShare?.(share)) {
      await navigator.share(share).catch(() => {}); // closing the sheet counts as an error
      return;
    }
    const link = window.document.createElement("a");
    link.href = url!;
    link.download = fileName;
    link.click();
  }
  return (
    <Button icon={icons.save} onClick={send}>
      Share or save a copy
    </Button>
  );
}

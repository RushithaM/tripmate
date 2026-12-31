"use client";

import type { Document, DocumentKind } from "@tripmate/shared";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { isSaved, keepOnly, loadFile } from "@/lib/files";
import { drawPage, openPdf, savePdfReader } from "@/lib/pdf";
import { Button, ErrorNote, Heading, Icon, icons, Title } from "./ui";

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

/** Opens a document without asking the server for a page, so it also works without internet. */
export function useOpenDocument() {
  const id = useSearchParams().get("doc");
  const pushed = useRef(false);
  return {
    id,
    open(documentId: string) {
      pushed.current = true;
      window.history.pushState(null, "", `?doc=${documentId}`);
      window.scrollTo(0, 0);
    },
    close() {
      if (pushed.current) window.history.back();
      else window.history.replaceState(null, "", window.location.pathname);
      pushed.current = false;
    },
  };
}

export function DocumentList({ documents, saved, detail, onOpen }: { documents: Document[]; saved: string[]; detail?: (document: Document) => string; onOpen: (id: string) => void }) {
  return kinds.map(({ kind, heading, icon }) => {
    const found = documents.filter((d) => d.kind === kind);
    if (found.length === 0) return null;
    return (
      <section key={kind} className="flex flex-col gap-2.5">
        <Heading>{heading}</Heading>
        {found.map((d) => (
          <button key={d.id} type="button" onClick={() => onOpen(d.id)} className="flex min-h-17 cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-card hover:bg-soft">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mint text-brand">
              <Icon path={icon} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold break-words">{d.name}</span>
              <span className="block text-sm text-muted">{detail && `${detail(d)}, `}
                {saved.includes(d.fileId) ? (detail ? "saved on this phone" : "Saved on this phone") : detail ? "not saved yet" : "Tap to open"}</span>
            </span>
            <Icon path={icons.next} size={18} />
          </button>
        ))}
      </section>
    );
  });
}

export function DocumentView({ document, source, onBack, children }: { document: Document; source: Source; onBack: () => void; children?: ReactNode }) {
  const file = useQuery({
    queryKey: ["file", source.scope, document.fileId],
    queryFn: () => loadFile(source.scope, document.fileId, () => source.getUrl(document.id)),
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  });
  return (
    <div className="flex min-h-dvh flex-col gap-5 px-5 pt-6 pb-8">
      <button type="button" aria-label="Back to documents" onClick={onBack} className="-ml-3 flex size-12 cursor-pointer items-center justify-center rounded-full hover:bg-soft">
        <Icon path={icons.back} />
      </button>
      <Title>{document.name}</Title>
      {file.data ? (
        <FilePreview key={document.fileId} file={file.data} name={document.name} />
      ) : file.error ? (
        <ErrorNote error={file.error} onRetry={() => file.refetch()} />
      ) : (
        <p role="status" className="rounded-2xl bg-soft py-24 text-center text-muted">
          Opening…
        </p>
      )}
      {file.data && <ShareFile file={file.data} name={document.name} />}
      {children}
    </div>
  );
}

const frame = "h-auto w-full rounded-2xl bg-white shadow-card";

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
      {state === "loading" && (
        <p role="status" className="rounded-2xl bg-soft py-24 text-center text-muted">
          Opening…
        </p>
      )}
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
    <Button look="outline" onClick={send}>
      Share or save a copy
    </Button>
  );
}

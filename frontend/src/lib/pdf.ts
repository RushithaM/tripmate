import type { PDFDocumentProxy } from "pdfjs-dist";

// The "legacy" build also runs on older phones.
const workerUrl = () => new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();

/** Loaded only when someone opens a PDF, because it is large. */
export async function loadPdfReader() {
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = workerUrl();
  return pdf;
}

/** Downloads the reader ahead of time, so saved PDFs open without internet. */
export async function savePdfReader() {
  await Promise.all([loadPdfReader(), fetch(workerUrl())]);
}

export async function openPdf(file: Blob): Promise<PDFDocumentProxy> {
  const pdf = await loadPdfReader();
  return pdf.getDocument({ data: await file.arrayBuffer() }).promise;
}

export async function drawPage(doc: PDFDocumentProxy, number: number, canvas: HTMLCanvasElement) {
  const page = await doc.getPage(number);
  const base = page.getViewport({ scale: 1 });
  // Sharp enough to zoom into, and small enough for a phone's memory.
  const scale = Math.min(1600 / base.width, 2400 / base.height);
  const viewport = page.getViewport({ scale });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
}

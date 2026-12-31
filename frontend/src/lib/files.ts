import { MAX_FILE_BYTES, type Upload } from "@tripmate/shared";

// Files opened on this phone are kept here, so they open without internet.
const SAVED = "tripmate-files";
const keyOf = (scope: string, fileId: string) => `/files/${scope}/${fileId}`;
// Missing in some private windows. Files then open online only.
const savedFiles = async () => (typeof caches === "undefined" ? null : caches.open(SAVED).catch(() => null));

/** Longest side of a photo after it is made smaller. Small print and QR codes stay readable. */
const MAX_SIDE = 2400;

/** Checks a chosen file. Photos are redrawn smaller, which also drops hidden details such as location. */
export async function prepareFile(file: File): Promise<Blob> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_FILE_BYTES) throw new Error("This PDF is over 10 MB. Choose a smaller one.");
    return file;
  }
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new Error("This file can’t be read. Choose a photo or PDF.");
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; // see-through pictures would turn black
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("This photo couldn’t be prepared. Try another one.");
  return blob;
}

/** Sends a file straight to private storage and returns its id. */
export async function sendFile(file: File, start: () => Promise<Upload>): Promise<string> {
  const body = await prepareFile(file);
  const { fileId, url } = await start();
  const res = await fetch(url, {
    method: "PUT",
    headers: { "content-type": body.type, "cache-control": "max-age=0" },
    body,
  }).catch(() => null);
  if (!res?.ok) throw new Error("The file didn’t upload. Check your connection and try again.");
  return fileId;
}

/** The file from this phone, or from storage the first time. */
export async function loadFile(scope: string, fileId: string, getUrl: () => Promise<{ url: string }>): Promise<Blob> {
  const saved = await savedFiles();
  const key = keyOf(scope, fileId);
  const found = await saved?.match(key);
  if (found) return found.blob();
  const { url } = await getUrl();
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) throw new Error("This file couldn’t be opened. Check your connection and try again.");
  // A full phone can refuse to save. The file still opens.
  await saved?.put(key, res.clone()).catch(() => {});
  return res.blob();
}

/** Removes saved files that were deleted, replaced, or are no longer shared with this person. */
export async function keepOnly(scope: string, fileIds: string[]) {
  const saved = await savedFiles();
  const keep = new Set(fileIds.map((id) => keyOf(scope, id)));
  for (const request of (await saved?.keys()) ?? []) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith(keyOf(scope, "")) && !keep.has(pathname)) await saved!.delete(request);
  }
}

export async function isSaved(scope: string, fileId: string) {
  return !!(await (await savedFiles())?.match(keyOf(scope, fileId)));
}

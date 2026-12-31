import { randomUUID } from "node:crypto";
import { fileTypes, MAX_FILE_BYTES } from "@tripmate/shared";
import { StorageClient } from "@supabase/storage-js";
import type { FastifyBaseLogger, FastifyPluginAsync } from "fastify";
import { HttpError } from "./errors";

/** Private file storage. Phones send and open files there directly, through short-lived links. */
export interface Files {
  uploadLink(path: string): Promise<string>;
  link(path: string): Promise<string>;
  /** What was uploaded, or null when nothing is there. */
  typeOf(path: string): Promise<string | null>;
  remove(paths: string[]): Promise<void>;
  removeFolder(folder: string): Promise<void>;
  /** Only present in local development. */
  devRoutes?: FastifyPluginAsync;
}

const BUCKET = "trip-files";
const LINK_SECONDS = 5 * 60;

/** Each trip has a folder. The name says who uploaded the file, so nobody can claim another person's. */
export const filePath = (tripId: string, by: string, fileId: string | null | undefined) =>
  fileId ? `${tripId}/${by}-${fileId}` : null;

export function needFiles(files: Files | null): Files {
  if (!files) throw new HttpError(503, "Files can't be added yet. File storage still needs to be set up.");
  return files;
}

export async function newUpload(files: Files | null, tripId: string, by: string) {
  const fileId = randomUUID();
  return { fileId, url: await needFiles(files).uploadLink(filePath(tripId, by, fileId)!) };
}

export async function checkUpload(files: Files | null, path: string | null) {
  const found = path && (await needFiles(files).typeOf(path));
  const type = fileTypes.find((t) => t === found);
  if (!type) throw new HttpError(400, "The file didn't arrive. Choose it again.");
  return type;
}

/** Deletes files that nothing uses any more. One that is missed goes when its trip is deleted. */
export async function discard(files: Files | null, log: FastifyBaseLogger, paths: (string | null)[]) {
  const found = paths.filter((path) => path !== null);
  if (!files || found.length === 0) return;
  await files.remove(found).catch((error) => log.warn(error));
}

export function supabaseFiles(supabaseUrl: string, secretKey: string): Files {
  const storage = new StorageClient(
    `${supabaseUrl.replace(/\/$/, "")}/storage/v1`,
    { apikey: secretKey, authorization: `Bearer ${secretKey}` },
    (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15_000) }),
  );
  const bucket = storage.from(BUCKET);
  const need = <T>({ data, error }: { data: T | null; error: Error | null }): T => {
    if (error || data === null) {
      throw Object.assign(new Error("File storage failed", { cause: error }), { statusCode: 500 });
    }
    return data;
  };

  let ready: Promise<void> | null = null;
  const makeBucket = async () => {
    if ((await storage.getBucket(BUCKET)).data) return;
    const made = await storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: MAX_FILE_BYTES,
      allowedMimeTypes: [...fileTypes],
    });
    // Another start may have made it a moment ago.
    if (made.error) need(await storage.getBucket(BUCKET));
  };

  const removeAll = async (paths: string[]) => {
    need(await bucket.remove(paths));
  };
  return {
    async uploadLink(path) {
      ready ??= makeBucket();
      await ready.catch((error) => {
        ready = null; // try again next time
        throw error;
      });
      return need(await bucket.createSignedUploadUrl(path)).signedUrl;
    },
    link: async (path) => need(await bucket.createSignedUrl(path, LINK_SECONDS)).signedUrl,
    async typeOf(path) {
      const { data } = await bucket.info(path);
      return data?.contentType ?? null;
    },
    remove: removeAll,
    async removeFolder(folder) {
      for (;;) {
        const { data, error } = await bucket.list(folder, { limit: 100 });
        if (error && (await storage.getBucket(BUCKET)).error?.message === "Bucket not found") return;
        const found = need({ data, error });
        if (found.length === 0) return;
        await removeAll(found.map((file) => `${folder}/${file.name}`));
      }
    },
  };
}

/** Keeps files in memory, for development and tests. */
export function localFiles() {
  const kept = new Map<string, { type: string; body: Buffer }>();
  const files = {
    uploadLink: async (path) => `/api/dev/files/${path}`,
    link: async (path) => `/api/dev/files/${path}`,
    typeOf: async (path) => kept.get(path)?.type ?? null,
    async remove(paths) {
      for (const path of paths) kept.delete(path);
    },
    async removeFolder(folder) {
      for (const path of kept.keys()) if (path.startsWith(`${folder}/`)) kept.delete(path);
    },
    async devRoutes(app) {
      app.removeAllContentTypeParsers();
      app.addContentTypeParser([...fileTypes], { parseAs: "buffer", bodyLimit: MAX_FILE_BYTES }, async (_req: unknown, body: Buffer) => body);
      app.put<{ Params: { "*": string } }>("/dev/files/*", async (req, reply) => {
        kept.set(req.params["*"], { type: req.headers["content-type"]!, body: req.body as Buffer });
        return reply.code(204).send();
      });
      app.get<{ Params: { "*": string } }>("/dev/files/*", async (req, reply) => {
        const file = kept.get(req.params["*"]);
        return file ? reply.type(file.type).send(file.body) : reply.code(404).send();
      });
    },
  } satisfies Files;
  return { ...files, stored: () => [...kept.keys()] };
}

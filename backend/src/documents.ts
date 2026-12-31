import {
  type DocumentPatch,
  document as documentSchema,
  documentInput,
  documentPatch,
  documents as documentsSchema,
  fileLink,
  upload,
} from "@tripmate/shared";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Db } from "./db/client";
import { documents, members, trips } from "./db/schema";
import { HttpError } from "./errors";
import { checkUpload, discard, type Files, filePath, needFiles, newUpload } from "./files";
import type { FindTrip } from "./tracking";

const BY = "organiser";
const tripParams = z.object({ tripId: z.uuid() });
const documentParams = tripParams.extend({ documentId: z.uuid() });

export const toDocument = (d: typeof documents.$inferSelect) => ({
  id: d.id,
  name: d.name,
  kind: d.kind,
  access: d.forEveryone ? "everyone" : (d.memberId ?? "organiser"),
  fileId: d.fileId,
  type: d.type,
});

/** The organiser's side of documents and the "Has ID ready" ticks. */
export function documentRoutes(app: FastifyInstance, db: Db, files: Files | null, findTrip: FindTrip) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  const accessColumns = async (tripId: string, access: DocumentPatch["access"]) => {
    if (access === undefined) return {};
    if (access === "everyone" || access === "organiser") {
      return { forEveryone: access === "everyone", memberId: null };
    }
    const [found] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.id, access), eq(members.tripId, tripId), isNotNull(members.approvedAt)));
    if (!found) throw new HttpError(400, "Choose someone on this trip");
    return { forEveryone: false, memberId: found.id };
  };
  const findDocument = async (tripId: string, documentId: string) => {
    const [found] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, documentId), eq(documents.tripId, tripId)));
    if (!found) throw new HttpError(404, "Document not found");
    return found;
  };

  api.get(
    "/trips/:tripId/documents",
    { schema: { params: tripParams, response: { 200: documentsSchema } } },
    async (req) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const [rows, people] = await Promise.all([
        db.select().from(documents).where(eq(documents.tripId, trip.id)).orderBy(asc(documents.createdAt)),
        db
          .select()
          .from(members)
          .where(and(eq(members.tripId, trip.id), eq(members.reply, "in"), isNotNull(members.approvedAt)))
          .orderBy(asc(members.createdAt)),
      ]);
      return {
        documents: rows.map(toDocument),
        ids: [
          { memberId: null, name: null, ready: trip.organiserIdReady },
          ...people.map((m) => ({ memberId: m.id, name: m.name, ready: m.idReady })),
        ],
      };
    },
  );

  api.post(
    "/trips/:tripId/uploads",
    { schema: { params: tripParams, response: { 200: upload } } },
    async (req) => newUpload(files, (await findTrip(db, req.params.tripId, req.user.id)).id, BY),
  );

  api.post(
    "/trips/:tripId/documents",
    { schema: { params: tripParams, body: documentInput, response: { 201: documentSchema } } },
    async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const { access, ...fields } = req.body;
      const columns = await accessColumns(trip.id, access);
      const type = await checkUpload(files, filePath(trip.id, BY, fields.fileId));
      const [row] = await db
        .insert(documents)
        .values({ forEveryone: false, ...fields, ...columns, type, tripId: trip.id })
        .returning();
      return reply.code(201).send(toDocument(row!));
    },
  );

  api.patch(
    "/trips/:tripId/documents/:documentId",
    { schema: { params: documentParams, body: documentPatch, response: { 200: documentSchema } } },
    async (req) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const before = await findDocument(trip.id, req.params.documentId);
      const { access, ...fields } = req.body;
      const columns = await accessColumns(trip.id, access);
      const replaced = fields.fileId !== undefined && fields.fileId !== before.fileId;
      const type = replaced ? await checkUpload(files, filePath(trip.id, BY, fields.fileId)) : before.type;
      const [row] = await db
        .update(documents)
        .set({ ...fields, ...columns, type })
        .where(eq(documents.id, before.id))
        .returning();
      if (!row) throw new HttpError(404, "Document not found");
      if (replaced) await discard(files, req.log, [filePath(trip.id, BY, before.fileId)]);
      return toDocument(row);
    },
  );

  api.delete("/trips/:tripId/documents/:documentId", { schema: { params: documentParams } }, async (req, reply) => {
    const trip = await findTrip(db, req.params.tripId, req.user.id);
    const found = await findDocument(trip.id, req.params.documentId);
    // The file goes first, so "deleted" is never said about a file that is still stored.
    await needFiles(files).remove([filePath(trip.id, BY, found.fileId)!]);
    await db.delete(documents).where(eq(documents.id, found.id));
    return reply.code(204).send();
  });

  api.get(
    "/trips/:tripId/documents/:documentId/file",
    { schema: { params: documentParams, response: { 200: fileLink } } },
    async (req) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const found = await findDocument(trip.id, req.params.documentId);
      return { url: await needFiles(files).link(filePath(trip.id, BY, found.fileId)!) };
    },
  );

  api.put(
    "/trips/:tripId/ids",
    { schema: { params: tripParams, body: z.object({ memberId: z.uuid().nullable(), ready: z.boolean() }) } },
    async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const { memberId, ready } = req.body;
      if (memberId === null) {
        await db.update(trips).set({ organiserIdReady: ready }).where(eq(trips.id, trip.id));
      } else {
        const [row] = await db
          .update(members)
          .set({ idReady: ready })
          .where(and(eq(members.id, memberId), eq(members.tripId, trip.id)))
          .returning({ id: members.id });
        if (!row) throw new HttpError(404, "Person not found");
      }
      return reply.code(204).send();
    },
  );
}

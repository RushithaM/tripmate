import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, expect, it } from "vitest";
import { type Auth, supabaseAuth } from "../src/auth";

const id = "0b1f7c1e-6f0f-4c55-9d0c-0d7f3f0f7a11";
let server: Server;
let url: string;
let auth: Auth;
let key: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair("ES256");
  key = pair.privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "ES256" };
  server = createServer((_req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  auth = supabaseAuth(url);
});
afterAll(() => server.close());

const token = (claims: object = {}, opts: { issuer?: string; audience?: string; exp?: string } = {}) =>
  new SignJWT({ user_metadata: { full_name: "Asha Rao" }, ...claims })
    .setProtectedHeader({ alg: "ES256", kid: "k1" })
    .setSubject(id)
    .setIssuer(opts.issuer ?? `${url}/auth/v1`)
    .setAudience(opts.audience ?? "authenticated")
    .setExpirationTime(opts.exp ?? "1h")
    .sign(key);

it("accepts a real Supabase login", async () => {
  expect(await auth.verify(await token())).toEqual({ id, name: "Asha Rao" });
});

it("refuses expired, foreign and anonymous logins", async () => {
  await expect(auth.verify(await token({}, { exp: "-1h" }))).rejects.toThrow();
  await expect(auth.verify(await token({}, { issuer: "https://other.example/auth/v1" }))).rejects.toThrow();
  await expect(auth.verify(await token({}, { audience: "anon" }))).rejects.toThrow();
  await expect(auth.verify(await token({ is_anonymous: true }))).rejects.toThrow();
});

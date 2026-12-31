import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";

export type Identity = { id: string; name: string };

export interface Auth {
  /** Returns who the token belongs to, or throws if it isn't valid. */
  verify(token: string): Promise<Identity>;
  /** Only present in local development. */
  devLogin?: (name: string) => Promise<string>;
}

/** Checks logins issued by Supabase, using its public signing keys. */
export function supabaseAuth(supabaseUrl: string): Auth {
  const issuer = `${supabaseUrl.replace(/\/$/, "")}/auth/v1`;
  const keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  return {
    async verify(token) {
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience: "authenticated",
        algorithms: ["ES256", "RS256"],
      });
      if (!payload.sub || payload.is_anonymous === true) throw new Error("Not a full account");
      const meta = (payload.user_metadata ?? {}) as { full_name?: string; name?: string };
      const name = meta.full_name || meta.name || "Traveller";
      return { id: payload.sub, name: String(name).slice(0, 80) };
    },
  };
}

/** A name-only login for local development. The key changes on every restart. */
export function devAuth(): Auth {
  const secret = randomBytes(32);
  return {
    async verify(token) {
      const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
      return { id: payload.sub!, name: String(payload.name) };
    },
    devLogin(name) {
      const h = createHash("sha256").update(name.toLowerCase()).digest("hex");
      const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
      return new SignJWT({ name })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(id)
        .setExpirationTime("7d")
        .sign(secret);
    },
  };
}

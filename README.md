# Tripmate

A phone-first web app for planning and tracking trips with friends.

- `frontend`: Next.js and Tailwind, hosted on Vercel
- `backend`: Fastify and TypeScript, hosted on Render
- `shared`: types and input checks used by both

## Run it on your computer

Needs Node 22 and pnpm. No accounts or settings are needed: it uses a small local
database and a name-only test login.

```
pnpm install
pnpm dev
```

Open http://localhost:3000. The local data is in `backend/.data`. The test login's key
changes when the backend restarts, so log in again with the same name to see the same trips.

## Check it

```
pnpm typecheck
pnpm test
pnpm build
```

## Put it online

1. **Supabase:** create a project in Singapore. Under Authentication > Sign In / Providers, keep
   Email on with "Confirm email", and set the minimum password length to 8. Under
   Authentication > URL Configuration, set the Site URL to the Vercel address. Supabase's
   built-in email only reaches members of the Supabase organisation, so add your own email
   sender (SMTP) before other organisers sign up.
2. **Render:** create a Blueprint from this repository (`render.yaml`). Fill in `DATABASE_URL`
   with Supabase's session pooler address (Connect > Session pooler), and `SUPABASE_SECRET_KEY`
   with a secret key (Settings > API Keys) for documents. Tables and the private file store are
   created on start.
3. **Vercel:** import this repository with `frontend` as the root folder. Fill in the values
   listed in `frontend/.env.example`.

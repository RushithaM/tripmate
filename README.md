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

1. **Supabase:** create a project in Singapore. Turn on Google under Authentication > Providers,
   and add the Vercel address under Authentication > URL Configuration.
2. **Render:** create a Blueprint from this repository (`render.yaml`). Fill in the values
   listed in `backend/.env.example`. Tables are created on start.
3. **Vercel:** import this repository with `frontend` as the root folder. Fill in the values
   listed in `frontend/.env.example`.

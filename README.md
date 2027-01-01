<div align="center">

<a href="https://tripmate-five-rosy.vercel.app"><img src="docs/images/cover.webp" alt="Tripmate on a computer and a phone, showing a trip to Goa" width="100%"></a>

# Tripmate

**Plan trips with friends, split the costs, and see what is still pending.**

[**Open the app**](https://tripmate-five-rosy.vercel.app) · [Features](#features) · [Run it locally](#run-it-locally) · [Deploy](#deploy)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0c2f3f?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-0c2f3f?logo=react&logoColor=white)
![Fastify 5](https://img.shields.io/badge/Fastify-5-0c2f3f?logo=fastify&logoColor=white)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-0c2f3f?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-0c2f3f?logo=supabase&logoColor=white)
[![MIT licence](https://img.shields.io/badge/licence-MIT-2aa793)](LICENSE)
![Installable web app](https://img.shields.io/badge/PWA-installable-2aa793)

</div>

Planning a group trip is the easy part. The hard part comes after: who is coming, who has paid,
who is booking the boat, and where the tickets are. Tripmate keeps all of that with the plan.
One person organises, and friends join from a link without making an account.

## See it work

A friend joins, gets approved and pays their share, with the organiser's phone alongside.

<div align="center">
<img src="docs/images/demo.gif" alt="A friend opens the invite link and joins, the organiser approves, the friend says they paid, and the organiser confirms the money arrived" width="700">
</div>

## Features

- **Plan:** places day by day, with times, notes, map links and photos.
- **Money:** shared costs, each person's share, and who still owes. Friends pay the organiser directly over UPI.
- **Documents:** tickets and bookings in private storage. Ones saved on the phone open without internet.
- **To do:** tasks with a due date and a person, and reminders ready to send on WhatsApp.
- **People:** one invite link. Friends answer "I'm in", "Maybe" or "Can't", and the organiser approves them.
- **Phone and computer:** installs to the home screen, with a full layout for larger screens.

<table>
  <tr>
    <td align="center"><img src="docs/images/phone-plan.webp" alt="Plan screen with the day's places on a timeline" width="200"><br><b>Plan</b></td>
    <td align="center"><img src="docs/images/phone-money.webp" alt="Money screen with the total paid, a payment to check and shared costs" width="200"><br><b>Money</b></td>
    <td align="center"><img src="docs/images/phone-documents.webp" alt="Documents screen with a flight, a hotel booking and scooter papers" width="200"><br><b>Documents</b></td>
    <td align="center"><img src="docs/images/phone-todo.webp" alt="To do screen with three of five tasks completed" width="200"><br><b>To do</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/phone-people.webp" alt="People screen with a request to join and the friends going" width="200"><br><b>People</b></td>
    <td align="center"><img src="docs/images/phone-trips.webp" alt="My trips screen with the next trip large and others below" width="200"><br><b>My trips</b></td>
    <td align="center"><img src="docs/images/phone-invite.webp" alt="What a friend sees when they open the invite link" width="200"><br><b>A friend's invite</b></td>
    <td align="center"><img src="docs/images/phone-pay.webp" alt="What a friend sees when paying their share by UPI" width="200"><br><b>Paying a share</b></td>
  </tr>
</table>

<details>
<summary><b>More screens on a computer</b></summary>
<br>

| Website | My trips |
|---|---|
| <img src="docs/images/desktop-website.webp" alt="The website visitors see before logging in"> | <img src="docs/images/desktop-trips.webp" alt="My trips on a computer"> |
| **Plan** | **Money** |
| <img src="docs/images/desktop-plan.webp" alt="A trip's plan on a computer"> | <img src="docs/images/desktop-money.webp" alt="A trip's shared costs on a computer"> |

</details>

## How payments work

Tripmate never holds or moves money. It keeps track of who has paid:

**Not paid** → the friend pays by UPI and taps "I've paid" → **Says paid** → the organiser checks
their bank and confirms → **Paid**

## How it is built

```mermaid
flowchart LR
  phone["Browser or installed app"] -->|pages and /api| web["Frontend<br>Next.js on Vercel"]
  web -->|passes /api on| api["Backend<br>Fastify on Render"]
  api --> db[("Supabase Postgres")]
  phone -->|organiser login| auth["Supabase Auth"]
  api -->|creates short-lived links| files[("Private file storage")]
  phone -->|sends and opens files| files
```

| Folder | What it holds | Main tools |
|---|---|---|
| [`frontend`](frontend) | The web app | Next.js, React, Tailwind CSS, TanStack Query |
| [`backend`](backend) | The API and database migrations | Fastify, Drizzle ORM, Zod, Vitest |
| [`shared`](shared) | Types and input checks used by both | Zod |

### Privacy and security

- The backend checks who is asking on every request. Someone else's trip looks the same as one that doesn't exist.
- Invite links are long and random, and the organiser can cancel them. Times, names and costs stay hidden until the organiser approves a friend.
- Files are private and open only through links that last five minutes.
- ID cards are never uploaded. Each person only ticks that theirs is ready.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation) 10.
No accounts or settings are needed.

```bash
git clone https://github.com/RushithaM/tripmate.git
cd tripmate
pnpm install
pnpm dev
```

Open <http://localhost:3000> and log in with any name. To try the friend's side, open a trip's
invite link in a private window.

Trips are saved in a small local database in `backend/.data`. Uploaded files are kept in memory,
so they are lost when the backend restarts. A restart also ends your login: log in with the same
name to see the same trips.

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the frontend on port 3000 and the backend on port 4000 |
| `pnpm test` | Runs the backend tests |
| `pnpm typecheck` | Checks the types in every package |
| `pnpm build` | Builds everything for production |

### Settings

Leave these empty to use the local database and the name-only login. In production the backend
won't start without `DATABASE_URL` and `SUPABASE_URL`.

| Where | Name | What it is |
|---|---|---|
| Backend | `DATABASE_URL` | Supabase's session pooler address |
| Backend | `SUPABASE_URL` | Your Supabase project's address |
| Backend | `SUPABASE_SECRET_KEY` | Secret key for file storage. Never put it in the frontend. |
| Frontend | `API_URL` | The backend's address |
| Frontend | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project's address |
| Frontend | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase's publishable key, which is safe in the browser |

## Deploy

<details>
<summary><b>Steps for Supabase, Render and Vercel</b></summary>

1. **Supabase:** create a project. Under **Authentication > Sign In / Providers**, keep Email on
   with "Confirm email", and set the minimum password length to 8. Supabase's built-in email only
   reaches members of your Supabase organisation, so add your own email sender (SMTP) before other
   people sign up.
2. **Render:** in your copy of the repository, change `SUPABASE_URL` in [`render.yaml`](render.yaml)
   to your own project's address. Create a Blueprint from the repository, then fill in
   `DATABASE_URL` (**Connect > Session pooler** in Supabase) and `SUPABASE_SECRET_KEY`
   (**Settings > API Keys**). The tables are created on start, and the private file store with the
   first upload. The region is set to Singapore and can't be changed after the service is created.
3. **Vercel:** import the repository with `frontend` as the root folder, and fill in the three
   frontend settings above.
4. **Supabase again:** under **Authentication > URL Configuration**, set the Site URL to your
   Vercel address.

</details>

Render's free service sleeps when nobody uses it, so the first visit after a quiet spell can take
about a minute.

## Licence

The code is under the [MIT licence](LICENSE). The photos in the screenshots belong to their
photographers and keep their own licences, listed in the [photo credits](docs/images/README.md).

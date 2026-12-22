# ResolveDesk (frontend)

Home page, sign-in, sign-up, email-code verification and Google sign-in for ResolveDesk.
Next.js (App Router), Tailwind CSS v4, shadcn/ui components, TanStack Query and ofetch.

## Run it

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000.

By default it runs in **demo mode** (no backend needed):

- Demo account: `maya@example.com` / `password123`
- New sign-ups use the demo code `123456`
- Data is kept in the browser's `localStorage`. It is not secure. Never type a real password.

## Pages

| Route          | What it is                                                         |
| -------------- | ------------------------------------------------------------------ |
| `/`            | Home page. The header changes when you sign in.                    |
| `/sign-in`     | Email and password, plus Google                                    |
| `/sign-up`     | Name, email, password, plus Google                                 |
| `/verify-email`| Enter the 6-digit code that was emailed (`?email=...`)             |

Not built yet: tickets, agent inbox, manager setup, super-admin `/platform` area, AI panel.

## Roles

| Role       | Meaning                                                    |
| ---------- | ---------------------------------------------------------- |
| `CUSTOMER` | Customer of a business that uses ResolveDesk               |
| `AGENT`    | Support agent in a business                                |
| `MANAGER`  | Manager in a business (also does the old "workspace admin" jobs) |
| `ADMIN`    | ResolveDesk's own super admin (platform level). `isSuperAdmin(user)` in `src/types/auth.ts` |

## Using the real backend

In `.env.local`:

```
NEXT_PUBLIC_USE_MOCK_API=false
NEXT_PUBLIC_API_URL=/api/v1
BACKEND_ORIGIN=http://localhost:5000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your Google client ID>
```

`BACKEND_ORIGIN` makes Next.js forward `/api/v1/*` to the Express API, so the browser sees one origin and the session cookies work. Restart `npm run dev` after changing env values. On Vercel, set the same variables and redeploy (`NEXT_PUBLIC_*` values are baked in at build time).

Backend `.env` needs `APP_ORIGIN` set to the frontend address (for example `http://localhost:3000`), because the backend rejects write requests from any other origin.

### Routes the frontend calls (relative to `/api/v1`)

| Call | Used for | Notes |
| ---- | -------- | ----- |
| `GET /auth/me` | current user | `{ data: user }`, 401 when signed out |
| `POST /auth/login` | sign in | sets cookies; the frontend then calls `/auth/me` |
| `POST /auth/register` | sign up | body `{ name, email, password }`; emails a 6-digit code |
| `POST /auth/verify-email` | confirm code | body `{ email, otp }`; signs the person in |
| `POST /auth/google` | Google sign-in | body `{ idToken }` from the Google button |
| `POST /auth/logout` | sign out | **does not exist in the backend yet** |

### Backend changes the frontend depends on

1. Cookies: `sameSite: "lax"` and `secure: true` in production (now `"none"` with `secure: false`, which browsers reject).
2. Add `POST /auth/logout` that clears both cookies.
3. `LoginZodSchema`: only require a non-empty password (it enforces the signup rules today).
4. Throw `AppError` instead of plain `Error` in `auth.service.ts`, otherwise every failure becomes a generic 500.
5. Remove `WORKSPACE_ADMIN` (three business roles: customer, agent, manager).
6. Business (workspace) endpoints: list my businesses and my role in each, and create one. Needed before tickets.

### Google sign-in

The Google button gives the browser an ID token and the frontend sends it to `POST /auth/google`. In Google Cloud Console, add the frontend address (for example `http://localhost:3000` and your Vercel URL) under **Authorized JavaScript origins**. Redirect URIs are not used. The client **secret** is never needed in the frontend.

## How it fits together

- `src/lib/api-client.ts` is the shared [ofetch](https://github.com/unjs/ofetch) client. It unwraps `{ data }` and turns both backend error shapes into an `ApiError` with field messages.
- `src/lib/auth-api.ts` is the only place that knows the auth routes. Change paths here if the backend changes.
- `src/lib/auth-mock.ts` is the fake backend used in demo mode.
- `src/hooks/use-auth.ts` wraps those functions in TanStack Query. Screens use only these hooks.
- `src/components/ui/` holds the shadcn/ui components. `components.json` is set up so `npx shadcn@latest add <component>` works.
- Colors and fonts are in `src/app/globals.css`.

# ResolveDesk Backend Startup Pack

A modular TypeScript, Express, Zod, and PostgreSQL starter for Dev-Force's ResolveDesk project. It includes API health checks, database-first startup, and Prisma 7 configuration for the Core backend.

## Getting started

Install Node.js 24, npm, and Git. Use Docker Compose if you want to run PostgreSQL locally.

```bash
git clone --branch startup-backend https://github.com/Rezwanul777/resolvedesk.git
cd resolvedesk/backend
code .
```

If you received the startup ZIP or Git bundle, open the extracted or cloned starter folder directly in VS Code.

Install dependencies and create your local environment file.

```powershell
npm ci
Copy-Item .env.example .env
```

In Git Bash, macOS, or Linux, use `cp .env.example .env` instead of `Copy-Item`. Skip the copy if you already have a `.env` file.

Set `DATABASE_URL` before starting the API. Authentication also needs separate
`JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values. Configure Redis and SMTP
for email OTP flows, Google credentials for Google sign-in, and Cloudinary
credentials for profile-image uploads. `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`,
and `SUPER_ADMIN_PASSWORD` are only needed when running the admin seed; the
seeded user's role is `ADMIN`.

### Option 1. Local PostgreSQL

```bash
docker compose up -d --wait postgres
npm run db:check
npm run dev
```

Compose uses local port 5432. If that port is already in use, change the host port in `compose.yaml` and update `DATABASE_URL` in `.env` to match.

### Option 2. Hosted PostgreSQL

Set `DATABASE_URL` in your local `.env` to your provider's PostgreSQL connection URL. For Prisma Postgres, use the pooled URL for the API. Set `DIRECT_URL` if your provider gives you a separate direct URL for Prisma migrations. Keep private credentials in `.env` and commit only `.env.example`.

```bash
npm run db:check
npm run dev
```

The API starts after PostgreSQL responds to `SELECT 1`.

```text
Connected to the database successfully.
Server is running on port 5000.
```

On connection failure, startup stops and the terminal shows an error code without exposing the connection URL. Restart the server after changing `.env`. If another application uses port 5000, stop it or set `PORT=5001` in `.env`.

### Service checks

| Endpoint | Checks |
| --- | --- |
| [GET /](http://127.0.0.1:5000/) | API name and health route. |
| [GET /api/v1/health](http://127.0.0.1:5000/api/v1/health) | Returns 200 while the API is running, even if the database disconnects after startup. |
| [GET /api/v1/ready](http://127.0.0.1:5000/api/v1/ready) | Returns 200 when PostgreSQL responds and 503 when the connection check fails. |

To debug with breakpoints, select **ResolveDesk API** under **Run and Debug** in VS Code. Stop `npm run dev` first if both use the same port.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/app.ts` | Express configuration, security middleware, frontend origin, and API routing. |
| `src/server.ts` | Database-first startup, HTTP server, and graceful shutdown. |
| `src/app/config/` | Loads `.env` and validates server configuration; exposes feature settings. |
| `src/app/lib/` | PostgreSQL readiness, Prisma, Redis, SMTP, Google OAuth, and Cloudinary clients. |
| `src/app/lib/logger.ts` | Structured logs. Request bodies and database URLs stay out of the logs. |
| `src/app/middleware/` | Request IDs, Zod validation, 404 handling, and a consistent error response. |
| `src/app/utils/` | Shared `AppError` and `sendResponse` helpers. |
| `src/app/modules/health/` | Working example of the route, controller, and service pattern. |
| `src/app/modules/index.ts` | Registers module routes. |
| `prisma/schema.prisma` and `prisma.config.ts` | Prisma 7 generator, datasource, and CLI configuration. |

Place each new module's routes, validation, controller, and service in `src/app/modules/<name>/`. The `validateRequest` middleware exposes parsed input through `res.locals.input`. Successful responses use `{ data: ... }`. Errors use `{ error: { code, message, fields?, requestId } }`.

## Dependency plan

| Phase | Packages |
| --- | --- |
| Core | Express, Zod, node-postgres, Prisma, bcrypt, JWT, Redis, SMTP, Google OAuth, Cloudinary, CORS, Helmet, and cookie parsing. Development tools include Prisma CLI, TypeScript, and tsx. |
| First Supporting feature | Add `socket.io` on the backend and `socket.io-client` on the frontend. Save replies through REST, then publish live updates to authorized ticket participants. |
| AI | Add the provider SDK when selected. The starter runs without Redis, a background worker, vector search, or AI credentials. |

## After you add Prisma models

The Prisma schema is split across `prisma/` and currently defines users and
admin audit logs. Apply it to your development database before using the
authentication and admin endpoints.

Run these commands against your development database.

```bash
npm run db:validate
npm run db:migrate -- --name init_core
npm run db:generate
```

The app's Prisma Client is configured in `src/app/lib/prisma.ts` and uses
`DATABASE_URL` for runtime queries. The Prisma CLI prefers `DIRECT_URL` when
configured. Coordinate with the team before running migrations against a
shared database.

## Checks and production build

```bash
npm run typecheck
npm test
npm run build
npm start
```

Start Core development with workspace access and authentication, then implement ticket creation, assignment, replies, and resolution. Add Socket.IO live replies as the first Supporting feature once the Core workflow is working.

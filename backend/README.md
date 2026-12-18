# ResolveDesk Backend Startup Pack

Dev-Force-এর Core backend শুরু করার জন্য TypeScript, Express, Zod ও PostgreSQL starter। Courier backend-এর `config`, `lib`, `middleware`, `modules` ও `utils` ফোল্ডার বিন্যাস অনুসরণ করা হয়েছে। ResolveDesk-এর জন্য আলাদা API, health checks ও Prisma setup দেওয়া আছে।

## VS Code-এ চালান

Node.js 24, npm ও Git রাখুন। লোকাল PostgreSQL চালাতে Docker Desktop অথবা Docker Compose ব্যবহার করুন।

ZIP খুলে `resolvedesk-backend` ফোল্ডারটি VS Code-এ খুলুন। টিমের Git bundle পেলে আগে এভাবে ক্লোন করুন।

```bash
git clone resolvedesk-backend.bundle resolvedesk-backend
cd resolvedesk-backend
code .
```

VS Code Terminal-এ প্যাকেজ বসান এবং পরিবেশ ফাইল তৈরি করুন।

```powershell
npm ci
Copy-Item .env.example .env
```

macOS বা Linux-এ `Copy-Item`-এর জায়গায় `cp .env.example .env` চালান। নিজের `.env` তৈরি হয়ে থাকলে কপি করার ধাপ বাদ দিন।

### নিজের কম্পিউটারে PostgreSQL

```bash
docker compose up -d --wait postgres
npm run db:check
npm run dev
```

Compose লোকাল পোর্ট `5432` ব্যবহার করে। পোর্টটি আগে থেকেই ব্যবহৃত হলে `compose.yaml`-এর host port এবং `.env`-এর port মিলিয়ে বদলান।

### Hosted PostgreSQL

নিজের `.env`-এ Prisma Console-এর নতুন pooled URL পুরোটা এক লাইনে `DATABASE_URL`-এ বসান। Docker-এর PostgreSQL চালাতে হবে না। হোস্ট আলাদা direct connection দিলে পরে Prisma migration-এর জন্য `DIRECT_URL` সেট করুন। শেয়ার বা কমিটের জন্য `.env.example` ব্যবহার করুন।

```bash
npm run db:check
npm run dev
```

`npm run dev` প্রথমে PostgreSQL-এ `SELECT 1` চালায়। সফল হলেই API চালু হয়।

```text
Connected to the database successfully.
Server is running on port 5000.
```

সংযোগ ব্যর্থ হলে টার্মিনালে URL প্রকাশ না করে error code দেখাবে, আর API চালু হবে না। পরিবর্তন করা `.env` পড়াতে সার্ভার আবার চালান। Courier বা অন্য অ্যাপ আগে থেকে 5000 পোর্টে চললে সেটি বন্ধ করুন, অথবা ResolveDesk-এর `.env`-এ `PORT=5001` দিন।

### যাচাই করার URL

| Endpoint | কী দেখাবে |
| --- | --- |
| [GET /](http://127.0.0.1:5000/) | API পরিচয় ও health route। |
| [GET /api/v1/health](http://127.0.0.1:5000/api/v1/health) | একবার API চালু হলে 200। পরে PostgreSQL বিচ্ছিন্ন হলেও health 200 থাকবে। |
| [GET /api/v1/ready](http://127.0.0.1:5000/api/v1/ready) | PostgreSQL-এ `SELECT 1` সফল হলে 200। URL না থাকলে বা সংযোগ ব্যর্থ হলে 503। |

VS Code-এর **Run and Debug → ResolveDesk API** দিয়ে breakpoint ব্যবহার করতে পারবেন। Debugger ও `npm run dev` একসঙ্গে একই পোর্টে চালাবেন না।

## কোথায় কী আছে

| Path | দায়িত্ব |
| --- | --- |
| `src/app.ts` | Express app, JSON limit, Helmet, frontend origin ও API mount। |
| `src/server.ts` | HTTP server, startup ও graceful shutdown। |
| `src/app/config/env.ts` | `.env` load ও Zod দিয়ে যাচাই। |
| `src/app/lib/database.ts` | PostgreSQL pool, readiness probe ও pool shutdown। |
| `src/app/lib/logger.ts` | JSON log। অনুরোধের body বা database URL লগ হয় না। |
| `src/app/middleware/` | Request ID, Zod request validation, 404 ও একরকম error response। |
| `src/app/utils/` | `AppError` ও `sendResponse`। |
| `src/app/modules/health/` | `routes → controller → service` বিন্যাসের চালু উদাহরণ। |
| `src/app/modules/index.ts` | নতুন module-এর router এখানে যুক্ত করবেন। |
| `prisma/schema.prisma` ও `prisma.config.ts` | Prisma 7-এর প্রস্তুত generator, datasource ও config। |

নতুন module-এর জন্য `src/app/modules/<name>/`-এ route, validation, controller ও service ফাইল রাখুন। Route-এ `validateRequest` দিলে controller-এ যাচাই করা তথ্য `res.locals.input`-এ পাওয়া যাবে। সফল ফল `{ data: ... }`, ত্রুটি `{ error: { code, message, fields?, requestId } }` আকারে ফেরে। Express 5 rejected async handler-কে error middleware-এ পাঠায়।

## কোন প্যাকেজ কখন

| সময় | প্যাকেজ |
| --- | --- |
| Starter-এ আছে | `express`, `zod`, `pg`, `dotenv`, `cors`, `helmet`, `@prisma/client`, `@prisma/adapter-pg`। ডেভেলপমেন্টে `prisma`, `typescript`, `tsx` ও TypeScript declaration packages। |
| Core Auth শুরু হলে | নির্বাচিত authentication পদ্ধতি অনুযায়ী password hashing ও cookie/session প্যাকেজ যোগ করুন। |
| প্রথম Supporting কাজ | ব্যাকএন্ডে `npm install socket.io` এবং ফ্রন্টএন্ডে `npm install socket.io-client`। Workspace ও ticket access যাচাই করার পর REST-এ সেভ হওয়া উত্তর live event হিসেবে পাঠাবেন। |
| AI শুরু হলে | Provider ঠিক করে তার SDK যোগ করুন। Starter চালাতে Redis, worker, vector search বা AI provider credentials লাগে না। |

## Prisma মডেল যোগ করার পর

এখন schema-তে কোনো business model বা migration নেই। Database startup check ও readiness সরাসরি `pg` ব্যবহার করে, তাই API চালাতে Prisma Client generate করতে হয় না। প্রথম model যোগ করলে নিজের development database-এ নিচের কমান্ড চালান।

```bash
npm run db:validate
npm run db:migrate -- --name init_core
npm run db:generate
```

এরপর `src/app/lib/prisma.ts`-তে `@prisma/adapter-pg` থেকে `PrismaPg` এবং `../../generated/prisma/client.js` থেকে generated `PrismaClient` ব্যবহার করে একবার client তৈরি করুন। Runtime adapter-এ `DATABASE_URL` দিন এবং server shutdown-এ client disconnect করুন। CLI config-এ `DIRECT_URL` থাকলে সেটি আগে ব্যবহার হবে। Existing team database-এ migration চালানোর আগে টিমের সঙ্গে পরিকল্পনা মিলিয়ে নিন।

## পরীক্ষা ও build

```bash
npm run typecheck
npm test
npm run build
npm start
```

**প্রথম PR-এর লক্ষ্য** হলো সদস্যপদ ও Workspace অনুমতি, তারপর টিকিট খোলা, দায়িত্ব দেওয়া, উত্তর ও সমাধানের flow। Data model, ticket/auth API এবং Socket.IO implementation এই startup pack-এর পরের ধাপ। Windows terminal-এ `npm` চালাতে OS-এর shell policy সমস্যা করলে একই কমান্ড `npm.cmd` দিয়েও চালাতে পারেন।

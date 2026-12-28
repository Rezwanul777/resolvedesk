# ResolveDesk

**Customer Support & Helpdesk SaaS · Dev-Force · Kaizen-7 · KZ7-04**

[Live demo](https://resolvedesk-frontend-840b8ce.vercel.app/) · [Frontend](./frontend/) · [Backend](./backend/)

ResolveDesk brings customer requests, conversations and deadlines into one shared inbox. Customers can follow a request from submission to resolution. Each support team works in its own workspace.

## Why it matters

- **Clear ownership.** Agents can see who owns a ticket and read its history, so customers can avoid repeating the same details.
- **Fewer missed deadlines.** Service-level agreement (SLA) timers track first replies and resolutions. The system warns staff before deadlines and escalates overdue tickets.
- **Less duplicate work.** AI suggests categories and flags related tickets. Agents review suggestions before applying them.

## User roles

| Role | Responsibilities |
| --- | --- |
| Customer | Submit tickets, attach files, track replies and rate the resolution. |
| Agent | Handle assigned tickets, add private notes, review AI suggestions and reply to customers. |
| Manager | Assign tickets, manage teams, set SLA policies and review performance reports. |
| Admin | Manage platform users and workspaces and review audit activity. |

## Technology

| Layer | Tools |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, TanStack Query |
| Backend | Node.js, Express, TypeScript, Socket.IO, Zod |
| Data and services | PostgreSQL, Prisma, Redis, Cloudinary, Google Sign-In, optional Gemini integration |

## Dev-Force project contributions

- **Rezwanul Haque — Team Lead & Backend Developer.** Database design, ticket APIs, real-time updates, AI assistance, SLA automation and dashboard integration.
- **Rakibul Hasan — Full-Stack Developer.** Authentication, user and admin APIs, and frontend sign-in integration.
- **Partha Chowdhury — Frontend Developer.** Registration, login and business workspace screens.
- **Sakimuzzaman — Backend Developer.** Workspace APIs, memberships, invitations, teams and category routing.

## Try the demo

Open **Sign in** and choose **Customer** to create a ticket. Switch to **Manager** to assign it, then **Agent** to reply. Switch back to **Customer** to see the response.

The four demo roles share data in the same browser profile. Demo suggestions use keywords and order numbers. Use sample data and select **Reset demo** to clear it.

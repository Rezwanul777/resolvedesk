-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PUBLIC', 'INTERNAL');

-- CreateEnum
CREATE TYPE "SLAKind" AS ENUM ('FIRST_REPLY', 'RESOLUTION');

-- CreateTable
CREATE TABLE "Ticket" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "ref" TEXT NOT NULL,
    "subject" VARCHAR(160) NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "requestedUrgency" "Priority",
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "lastActivityAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstResolvedAt" TIMESTAMPTZ(3),
    "closedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requesterId" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "ownerId" UUID,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "oldValue" JSONB,
    "newValue" JSONB,
    "visibility" "Visibility" NOT NULL DEFAULT 'INTERNAL',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorMemberId" UUID,
    "ticketId" UUID NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
    "isInitial" BOOLEAN NOT NULL DEFAULT false,
    "clientMessageId" TEXT NOT NULL,
    "requestReopen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" UUID NOT NULL,
    "ticketId" UUID NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketSubmission" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "requesterId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "ticketId" UUID,
    "responseSnapshot" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SLAPolicy" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "priority" "Priority" NOT NULL,
    "replyMinutes" INTEGER NOT NULL,
    "resolveMinutes" INTEGER NOT NULL,
    "warnBeforeMinutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SLAPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscalationRecipient" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "memberId" UUID NOT NULL,

    CONSTRAINT "EscalationRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SLATarget" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "kind" "SLAKind" NOT NULL,
    "dueAt" TIMESTAMPTZ(3) NOT NULL,
    "warnAt" TIMESTAMPTZ(3) NOT NULL,
    "completedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "policyId" UUID NOT NULL,
    "ticketId" UUID NOT NULL,

    CONSTRAINT "SLATarget_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Ticket_workspaceId_status_lastActivityAt_id_idx" ON "Ticket"("workspaceId", "status", "lastActivityAt", "id");

-- CreateIndex
CREATE INDEX "Ticket_workspaceId_teamId_ownerId_idx" ON "Ticket"("workspaceId", "teamId", "ownerId");

-- CreateIndex
CREATE INDEX "Ticket_workspaceId_requesterId_createdAt_idx" ON "Ticket"("workspaceId", "requesterId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_workspaceId_ref_key" ON "Ticket"("workspaceId", "ref");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_workspaceId_requesterId_id_key" ON "Ticket"("workspaceId", "requesterId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_workspaceId_id_key" ON "Ticket"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "Activity_ticketId_createdAt_id_idx" ON "Activity"("ticketId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Message_ticketId_createdAt_id_idx" ON "Message"("ticketId", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Message_ticketId_authorId_clientMessageId_key" ON "Message"("ticketId", "authorId", "clientMessageId");

-- CreateIndex
CREATE UNIQUE INDEX "TicketSubmission_ticketId_key" ON "TicketSubmission"("ticketId");

-- CreateIndex
CREATE UNIQUE INDEX "TicketSubmission_workspaceId_requesterId_key_key" ON "TicketSubmission"("workspaceId", "requesterId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "TicketSubmission_workspaceId_requesterId_ticketId_key" ON "TicketSubmission"("workspaceId", "requesterId", "ticketId");

-- CreateIndex
CREATE UNIQUE INDEX "SLAPolicy_workspaceId_priority_key" ON "SLAPolicy"("workspaceId", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "SLAPolicy_workspaceId_id_key" ON "SLAPolicy"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "EscalationRecipient_workspaceId_memberId_key" ON "EscalationRecipient"("workspaceId", "memberId");

-- CreateIndex
CREATE INDEX "SLATarget_workspaceId_completedAt_dueAt_idx" ON "SLATarget"("workspaceId", "completedAt", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "SLATarget_ticketId_kind_key" ON "SLATarget"("ticketId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "Category_workspaceId_id_key" ON "Category"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_workspaceId_requesterId_fkey" FOREIGN KEY ("workspaceId", "requesterId") REFERENCES "Member"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_workspaceId_teamId_fkey" FOREIGN KEY ("workspaceId", "teamId") REFERENCES "Team"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_workspaceId_categoryId_fkey" FOREIGN KEY ("workspaceId", "categoryId") REFERENCES "Category"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_workspaceId_teamId_ownerId_fkey" FOREIGN KEY ("workspaceId", "teamId", "ownerId") REFERENCES "TeamMember"("workspaceId", "teamId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_workspaceId_actorMemberId_fkey" FOREIGN KEY ("workspaceId", "actorMemberId") REFERENCES "Member"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_workspaceId_ticketId_fkey" FOREIGN KEY ("workspaceId", "ticketId") REFERENCES "Ticket"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_workspaceId_authorId_fkey" FOREIGN KEY ("workspaceId", "authorId") REFERENCES "Member"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_workspaceId_ticketId_fkey" FOREIGN KEY ("workspaceId", "ticketId") REFERENCES "Ticket"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "TicketSubmission" ADD CONSTRAINT "TicketSubmission_workspaceId_requesterId_fkey" FOREIGN KEY ("workspaceId", "requesterId") REFERENCES "Member"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "TicketSubmission" ADD CONSTRAINT "TicketSubmission_workspaceId_requesterId_ticketId_fkey" FOREIGN KEY ("workspaceId", "requesterId", "ticketId") REFERENCES "Ticket"("workspaceId", "requesterId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SLAPolicy" ADD CONSTRAINT "SLAPolicy_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "EscalationRecipient" ADD CONSTRAINT "EscalationRecipient_workspaceId_memberId_fkey" FOREIGN KEY ("workspaceId", "memberId") REFERENCES "Member"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SLATarget" ADD CONSTRAINT "SLATarget_workspaceId_policyId_fkey" FOREIGN KEY ("workspaceId", "policyId") REFERENCES "SLAPolicy"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SLATarget" ADD CONSTRAINT "SLATarget_workspaceId_ticketId_fkey" FOREIGN KEY ("workspaceId", "ticketId") REFERENCES "Ticket"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE "SLAPolicy" ADD CONSTRAINT "valid_sla_minutes"
CHECK ("warnBeforeMinutes" > 0 AND "warnBeforeMinutes" < LEAST("replyMinutes","resolveMinutes"));
ALTER TABLE "SLATarget" ADD CONSTRAINT "warning_before_deadline" CHECK ("warnAt" < "dueAt");
CREATE UNIQUE INDEX "one_initial_message" ON "Message" ("ticketId") WHERE "isInitial";
ALTER TABLE "Message" ADD CONSTRAINT "public_initial_message" CHECK (NOT "isInitial" OR "visibility" = 'PUBLIC');

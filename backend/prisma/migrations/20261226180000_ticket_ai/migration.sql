CREATE TABLE "AISetting" (
  "workspaceId" UUID NOT NULL PRIMARY KEY,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"(id) ON DELETE CASCADE
);
CREATE TABLE "AIJob" (
  "id" UUID NOT NULL PRIMARY KEY,
  "workspaceId" UUID NOT NULL,
  "ticketId" UUID NOT NULL,
  "requestedBy" UUID NOT NULL,
  "sourceTicketVersion" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'QUEUED',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "errorCode" TEXT,
  "suggestionId" UUID,
  FOREIGN KEY ("workspaceId","ticketId") REFERENCES "Ticket"("workspaceId","id") ON DELETE CASCADE
);
CREATE UNIQUE INDEX "AIJob_workspaceId_requestedBy_key_key" ON "AIJob" ("workspaceId", "requestedBy", "key");
CREATE INDEX "AIJob_status_availableAt_idx" ON "AIJob" ("status", "availableAt");
CREATE TABLE "AIReview" (
  "id" UUID NOT NULL PRIMARY KEY,
  "workspaceId" UUID NOT NULL,
  "ticketId" UUID NOT NULL,
  "requestedBy" UUID NOT NULL,
  "sourceTicketVersion" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "result" JSONB NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedBy" UUID,
  "reviewedAt" TIMESTAMPTZ(3),
  "oldCategoryId" UUID,
  "newCategoryId" UUID,
  FOREIGN KEY ("workspaceId","ticketId") REFERENCES "Ticket"("workspaceId","id") ON DELETE CASCADE
);
CREATE INDEX "AIReview_workspaceId_ticketId_createdAt_idx" ON "AIReview" ("workspaceId", "ticketId", "createdAt");
CREATE TABLE "Embedding" (
  "workspaceId" UUID NOT NULL,
  "ticketId" UUID NOT NULL,
  "sourceVersion" INTEGER NOT NULL,
  "model" TEXT NOT NULL,
  "vector" DOUBLE PRECISION[] NOT NULL,
  PRIMARY KEY ("ticketId", "sourceVersion", "model"),
  CHECK (cardinality("vector")=768),
  FOREIGN KEY ("workspaceId","ticketId") REFERENCES "Ticket"("workspaceId","id") ON DELETE CASCADE
);
CREATE TABLE "DuplicateLink" (
  "id" UUID NOT NULL PRIMARY KEY,
  "workspaceId" UUID NOT NULL,
  "ticketLowId" UUID NOT NULL,
  "ticketHighId" UUID NOT NULL,
  "linkedBy" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("ticketLowId" < "ticketHighId"),
  FOREIGN KEY ("workspaceId","ticketLowId") REFERENCES "Ticket"("workspaceId","id") ON DELETE CASCADE,
  FOREIGN KEY ("workspaceId","ticketHighId") REFERENCES "Ticket"("workspaceId","id") ON DELETE CASCADE
);
CREATE UNIQUE INDEX "DuplicateLink_workspaceId_ticketLowId_ticketHighId_key" ON "DuplicateLink" ("workspaceId", "ticketLowId", "ticketHighId");

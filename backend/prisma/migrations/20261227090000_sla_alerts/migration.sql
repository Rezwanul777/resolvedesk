ALTER TYPE "NotificationType" ADD VALUE 'NEW_TICKET';
ALTER TYPE "NotificationType" ADD VALUE 'ASSIGNMENT';
ALTER TYPE "NotificationType" ADD VALUE 'CUSTOMER_REPLY';
ALTER TYPE "NotificationType" ADD VALUE 'STAFF_REPLY';
ALTER TYPE "NotificationType" ADD VALUE 'STATUS_CHANGE';
ALTER TYPE "NotificationType" ADD VALUE 'SLA_WARNING';
ALTER TYPE "NotificationType" ADD VALUE 'SLA_BREACH';

BEGIN;
ALTER TABLE "Notification" ALTER COLUMN "mentionId" DROP NOT NULL,
  ADD COLUMN "ticketId" uuid, ADD COLUMN "dedupeKey" text;
UPDATE "Notification" n SET "ticketId"=msg."ticketId","dedupeKey"='mention:'||m.id
FROM "Mention" m JOIN "Message" msg ON msg.id=m."messageId"
WHERE n."mentionId"=m.id;
ALTER TABLE "Notification" ALTER COLUMN "ticketId" SET NOT NULL,
  ALTER COLUMN "dedupeKey" SET NOT NULL,
  ADD CONSTRAINT "Notification_workspaceId_ticketId_fkey" FOREIGN KEY ("workspaceId","ticketId")
    REFERENCES "Ticket"("workspaceId",id) ON DELETE CASCADE ON UPDATE NO ACTION;
CREATE UNIQUE INDEX "Notification_memberId_dedupeKey_key" ON "Notification"("memberId","dedupeKey");
CREATE TABLE "NotificationOutbox" (
  "notificationId" uuid PRIMARY KEY REFERENCES "Notification"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX "NotificationOutbox_createdAt_idx" ON "NotificationOutbox"("createdAt");
CREATE TABLE "SLAJob" (
  "targetId" uuid NOT NULL REFERENCES "SLATarget"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  stage text NOT NULL CHECK (stage IN ('WARNING','BREACH')),
  "runAt" timestamptz(3) NOT NULL, "finishedAt" timestamptz(3),
  fired boolean NOT NULL DEFAULT false, PRIMARY KEY ("targetId",stage)
);
CREATE INDEX "SLAJob_finishedAt_runAt_idx" ON "SLAJob"("finishedAt","runAt");

-- Existing targets keep their report history. Schedule only newly created targets.
CREATE FUNCTION rd_schedule() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "SLAJob" ("targetId",stage,"runAt") VALUES
    (NEW.id,'WARNING',NEW."warnAt"),(NEW.id,'BREACH',NEW."dueAt"+interval '1 millisecond');
  RETURN NEW;
END $$;
CREATE TRIGGER rd_schedule AFTER INSERT ON "SLATarget" FOR EACH ROW EXECUTE FUNCTION rd_schedule();

-- Existing mention handler already publishes after commit.
CREATE FUNCTION rd_outbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.type <> 'MENTION' THEN
    INSERT INTO "NotificationOutbox" ("notificationId") VALUES (NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rd_outbox AFTER INSERT ON "Notification" FOR EACH ROW EXECUTE FUNCTION rd_outbox();

CREATE FUNCTION rd_ticket_notice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO "Notification"(id,"workspaceId","ticketId","memberId",type,"dedupeKey")
    SELECT gen_random_uuid(),NEW."workspaceId",NEW.id,m.id,'NEW_TICKET','new:'||NEW.id
    FROM "Member" m JOIN "MemberRole" r ON r."memberId"=m.id
    WHERE m."workspaceId"=NEW."workspaceId" AND m.active AND r.role='MANAGER'
    ON CONFLICT DO NOTHING;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO "Notification"(id,"workspaceId","ticketId","memberId",type,"dedupeKey")
    VALUES(gen_random_uuid(),NEW."workspaceId",NEW.id,NEW."requesterId",'STATUS_CHANGE','status:'||NEW.id||':'||NEW.version)
    ON CONFLICT DO NOTHING;
  END IF;
  IF NEW."ownerId" IS NOT NULL AND (TG_OP='INSERT' OR NEW."ownerId" IS DISTINCT FROM OLD."ownerId") THEN
    INSERT INTO "Notification"(id,"workspaceId","ticketId","memberId",type,"dedupeKey")
    SELECT gen_random_uuid(),NEW."workspaceId",NEW.id,tm."memberId",'ASSIGNMENT','assignment:'||NEW.id||':'||NEW.version
    FROM "TeamMember" tm WHERE tm.id=NEW."ownerId" AND tm.active ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rd_ticket_notice AFTER INSERT OR UPDATE OF "ownerId",status ON "Ticket"
  FOR EACH ROW EXECUTE FUNCTION rd_ticket_notice();

CREATE FUNCTION rd_reply_notice() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE t "Ticket"%ROWTYPE; recipient uuid; kind "NotificationType";
BEGIN
  SELECT * INTO t FROM "Ticket" WHERE id=NEW."ticketId";
  IF NEW."authorId"=t."requesterId" THEN
    SELECT "memberId" INTO recipient FROM "TeamMember" WHERE id=t."ownerId" AND active;
    kind:='CUSTOMER_REPLY';
  ELSE
    recipient:=t."requesterId";
    kind:='STAFF_REPLY';
  END IF;
  IF recipient IS NOT NULL AND recipient<>NEW."authorId" THEN
    INSERT INTO "Notification"(id,"workspaceId","ticketId","memberId",type,"dedupeKey")
    VALUES(gen_random_uuid(),NEW."workspaceId",t.id,recipient,kind,'reply:'||NEW.id)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rd_reply_notice AFTER INSERT ON "Message" FOR EACH ROW
  WHEN (NEW.visibility='PUBLIC' AND NOT NEW."isInitial") EXECUTE FUNCTION rd_reply_notice();
COMMIT;

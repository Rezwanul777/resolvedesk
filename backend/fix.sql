-- DO $$
-- BEGIN
--   -- Change id to TEXT (the existing primary key is kept)
--   ALTER TABLE "AuditLog"
--     ALTER COLUMN "id" TYPE TEXT USING "id"::TEXT;

--   -- Add the primary key only if the table has none
--   IF NOT EXISTS (
--     SELECT 1 FROM pg_constraint
--     WHERE conrelid = '"AuditLog"'::regclass AND contype = 'p'
--   ) THEN
--     ALTER TABLE "AuditLog"
--       ADD CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id");
--   END IF;

--   -- Remove leftover enums
--   DROP TYPE IF EXISTS "Priority";
--   DROP TYPE IF EXISTS "SLAKind";
--   DROP TYPE IF EXISTS "TicketStatus";
--   DROP TYPE IF EXISTS "Visibility";
-- END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Member_userId_fkey'
      AND conrelid = '"Member"'::regclass
  ) THEN
    ALTER TABLE "Member"
      ADD CONSTRAINT "Member_userId_fkey"
      FOREIGN KEY ("userId")
      REFERENCES "User"("id")
      ON DELETE RESTRICT
      ON UPDATE NO ACTION;
  END IF;
END $$;
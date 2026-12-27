-- Optional second migration when pgvector is available on the development DB.
BEGIN;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE OR REPLACE VIEW "AIEmbedding768" AS
 SELECT "workspaceId","ticketId","sourceVersion","model","vector"::vector(768) AS embedding FROM "Embedding";
COMMIT;

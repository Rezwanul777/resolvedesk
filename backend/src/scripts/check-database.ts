import { loadEnv } from "../app/config/env.js";
import { createDatabase, DatabaseConnectionError } from "../app/lib/database.js";
import { logger } from "../app/lib/logger.js";

try {
  const config = loadEnv();
  const database = createDatabase(config.DATABASE_URL);

  try {
    await database.connect();
    logger.info("postgres_ready");
  } finally {
    await database.close();
  }
} catch (error) {
  if (error instanceof DatabaseConnectionError) {
    logger.error("postgres_unavailable", {
      code: error.code,
      reason: error.message,
    });
  } else {
    logger.error("database_check_failed", {
      reason: error instanceof Error && error.message.startsWith("Invalid environment settings:")
        ? error.message
        : "Unable to check database",
    });
  }
  process.exitCode = 1;
}

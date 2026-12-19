import { once } from "node:events";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadEnv } from "./app/config/env.js";
import { createDatabase, DatabaseConnectionError } from "./app/lib/database.js";
import { logger } from "./app/lib/logger.js";

async function main(): Promise<void> {
  const config = loadEnv();
  const database = createDatabase(config.DATABASE_URL);
  const server = createServer(createApp({ config, database }));
  let shuttingDown = false;

  async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("shutdown_started", { signal });

    const deadline = setTimeout(() => {
      logger.error("shutdown_timeout");
      process.exit(1);
    }, 8_000).unref();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await database.close();
      clearTimeout(deadline);
      logger.info("shutdown_complete");
    } catch {
      logger.error("shutdown_failed");
      process.exit(1);
    }
  }

  try {
    await database.connect();
    console.log("Connected to the database successfully.");

    await once(server.listen(config.PORT, config.HOST), "listening");
    console.log(`Server is running on port ${config.PORT}.`);
  } catch (error) {
    await database.close();
    throw error;
  }

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

try {
  await main();
} catch (error) {
  if (error instanceof DatabaseConnectionError) {
    console.error(`Database connection failed [${error.code}]. ${error.message}`);
  } else if (typeof error === "object" && error !== null && "code" in error && error.code === "EADDRINUSE") {
    console.error("Server could not start [EADDRINUSE]. Stop the other server or use another PORT in .env.");
  } else if (error instanceof Error && error.message.startsWith("Invalid environment settings:")) {
    console.error(error.message);
  } else {
    console.error("Server could not start. Check HOST and PORT in .env.");
  }
  process.exitCode = 1;
}

import { startOutbox } from "./app/modules/sla/outbox.js";
import {cleanupExpiredStagingAttachments} from "./app/modules/attachments/attachment.service.js";
import { attachRealtime } from "./app/realtime/server.js";
import authConfig from "./app/config/index.js";
import { once } from "node:events";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadEnv } from "./app/config/env.js";
import { createDatabase, DatabaseConnectionError } from "./app/lib/database.js";
import { closeRedis, connectRedis } from "./app/lib/redis.js";
import { prisma } from "./app/lib/prisma.js";
import { logger } from "./app/lib/logger.js";
import { seedAdmin } from "./app/utils/seed.js";

async function main(): Promise<void> {
  const config = loadEnv();
  const database = createDatabase(config.DATABASE_URL);
  const server = createServer(createApp({ config, database }));
  const realtime = attachRealtime(server, prisma, config.APP_ORIGIN, authConfig.jwt_access_secret);
  const stopOutbox = startOutbox();
  let cleanupRunning=false;
  const cleanup=setInterval(async()=>{
    if(cleanupRunning) return;
    cleanupRunning=true;
    try {await cleanupExpiredStagingAttachments();}
    catch {logger.warn("attachment_cleanup_failed");}
    finally {cleanupRunning=false;}
  }, 5*60_000).unref();
  let shuttingDown = false;

  async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(cleanup);
    stopOutbox();
    logger.info("shutdown_started", { signal });

    const deadline = setTimeout(() => {
      logger.error("shutdown_timeout");
      process.exit(1);
    }, 8_000).unref();

    try {
      await realtime.close();
      await Promise.all([database.close(), prisma.$disconnect(), closeRedis()]);
      clearTimeout(deadline);
      logger.info("shutdown_complete");
    } catch {
      logger.error("shutdown_failed");
      process.exit(1);
    }
  }

  try {
    await database.connect();
    console.log("Database Connect Successfully");

    const adminSeed = await seedAdmin();
    if (adminSeed.created) {
      console.log("Admin Create Successfully");
      console.log("Admin Details:");
      console.log(JSON.stringify(adminSeed.admin, null, 2));
    } else {
      console.log("Admin Already Created");
    }

    await connectRedis();
    console.log("Redis Connect Successfully");

    await once(server.listen(config.PORT, config.HOST), "listening");
    console.log(`Server is running on port ${config.PORT}.`);
  } catch (error) {
    await realtime.close();
    await database.close();
    await Promise.all([prisma.$disconnect(), closeRedis()]);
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

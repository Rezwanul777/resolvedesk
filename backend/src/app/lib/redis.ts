// import "dotenv/config";
// import { createClient } from "redis";
// import { logger } from "./logger.js";

// function resolveRedisUrl(): string | undefined {
//   const configuredUrl = process.env.REDIS_URL?.trim();
//   if (configuredUrl) return configuredUrl;

//   const host = process.env.REDIS_HOST?.trim();
//   if (!host) return undefined;

//   const port = Number(process.env.REDIS_PORT ?? 6379);
//   if (!Number.isInteger(port) || port < 1 || port > 65535) {
//     throw new Error("REDIS_PORT must be a valid TCP port.");
//   }

//   const url = new URL(`redis://${host}:${port}`);
//   const username = process.env.REDIS_USER?.trim();
//   const password = process.env.REDIS_PASSWORD;
//   if (username) url.username = username;
//   if (password) url.password = password;
//   return url.toString();
// }

// const redisUrl = resolveRedisUrl();
// export const redisClient = createClient(redisUrl ? { url: redisUrl } : {});

// redisClient.on("error", () => {
//   logger.error("redis_connection_error");
// });

// export async function connectRedis(): Promise<void> {
//   if (!redisUrl) {
//     throw new Error("Set REDIS_URL or REDIS_HOST in the .env file before starting the API.");
//   }

//   try {
//     await redisClient.connect();
//     await redisClient.ping();
//   } catch {
//     logger.error("redis_connection_failed");
//     throw new Error("Redis connection failed. Check the Redis host, port, and credentials.");
//   }
// }

// export async function closeRedis(): Promise<void> {
//   if (redisClient.isOpen) {
//     await redisClient.quit();
//   }
// }


import "dotenv/config";
import { createClient } from "redis";
import { logger } from "./logger.js";

const redisDisabled =
  process.env.REDIS_DISABLED?.trim().toLowerCase() === "true" ||
  process.env.SKIP_REDIS?.trim().toLowerCase() === "true";

function resolveRedisUrl(): string | undefined {
  if (redisDisabled) return undefined;

  const configuredUrl = process.env.REDIS_URL?.trim();
  if (configuredUrl) return configuredUrl;

  const host = process.env.REDIS_HOST?.trim();
  if (!host) return undefined;

  const port = Number(process.env.REDIS_PORT ?? 6379);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("REDIS_PORT must be a valid TCP port.");
  }

  const url = new URL(`redis://${host}:${port}`);
  const username = process.env.REDIS_USER?.trim();
  const password = process.env.REDIS_PASSWORD;
  if (username) url.username = username;
  if (password) url.password = password;
  return url.toString();
}

const redisUrl = resolveRedisUrl();
export const redisClient = redisUrl ? createClient({ url: redisUrl }) : undefined;

if (redisClient) {
  redisClient.on("error", () => {
    logger.error("redis_connection_error");
  });
}

export async function connectRedis(): Promise<void> {
  if (redisDisabled || !redisUrl || !redisClient) {
    logger.warn("redis_skipped");
    return;
  }

  try {
    await redisClient.connect();
    await redisClient.ping();
  } catch {
    logger.error("redis_connection_failed");
    throw new Error("Redis connection failed. Check the Redis host, port, and credentials.");
  }
}

export async function closeRedis(): Promise<void> {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
} 
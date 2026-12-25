import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";
import { z } from "zod";
import { createApp } from "../src/app.js";
import config from "../src/app/config/index.js";
import { readEnv } from "../src/app/config/env.js";
import { createDatabase, type DatabaseStatus } from "../src/app/lib/database.js";

const allowedOrigin = "http://localhost:3000";
const databaseResponse = z.object({
  data: z.object({ database: z.enum(["up", "down", "not_configured"]) }),
});
const errorResponse = z.object({
  error: z.object({ code: z.string(), requestId: z.string() }),
});

test("development defaults work without an environment file", () => {
  const env = readEnv({});
  assert.equal(env.PORT, 5000);
  assert.equal(env.HOST, "127.0.0.1");
  assert.equal(env.DATABASE_URL, undefined);
});

test("invalid values are not included in environment errors", () => {
  const invalidValue = "invalid-private-test-value";
  assert.throws(
    () => readEnv({ DATABASE_URL: invalidValue, PORT: "bogus" }),
    (error: unknown) =>
      error instanceof Error &&
      error.message.includes("DATABASE_URL") &&
      error.message.includes("PORT") &&
      !error.message.includes(invalidValue),
  );
});

test("JWT expiry settings accept human-readable duration values", () => {
  const previousAccessExpiry = process.env.JWT_ACCESS_EXPIRES_IN;
  const previousRefreshExpiry = process.env.JWT_REFRESH_EXPIRES_IN;

  try {
    process.env.JWT_ACCESS_EXPIRES_IN = "15m";
    process.env.JWT_REFRESH_EXPIRES_IN = "7d";
    assert.equal(config.jwt_access_expires_in, 900);
    assert.equal(config.jwt_refresh_expires_in, 604800);
  } finally {
    if (previousAccessExpiry === undefined) delete process.env.JWT_ACCESS_EXPIRES_IN;
    else process.env.JWT_ACCESS_EXPIRES_IN = previousAccessExpiry;
    if (previousRefreshExpiry === undefined) delete process.env.JWT_REFRESH_EXPIRES_IN;
    else process.env.JWT_REFRESH_EXPIRES_IN = previousRefreshExpiry;
  }
});

test("the PostgreSQL probe handles missing configuration and a refused connection", async () => {
  const missing = createDatabase();
  assert.equal(await missing.check(), "not_configured");
  await assert.rejects(() => missing.connect(), { code: "DATABASE_URL_MISSING" });
  await missing.close();

  const unavailable = createDatabase("postgres://test:test@127.0.0.1:1/test");
  try {
    assert.equal(await unavailable.check(), "down");
    await assert.rejects(() => unavailable.connect(), {
      code: "ECONNREFUSED",
      message: "The PostgreSQL host refused the connection.",
    });
  } finally {
    await unavailable.close();
  }
});

test("HTTP starter contract", async (t) => {
  let databaseStatus: DatabaseStatus = "not_configured";
  let checks = 0;
  const app = createApp({
    config: { APP_ORIGIN: allowedOrigin },
    database: {
      async check() {
        checks += 1;
        return databaseStatus;
      },
      async close() {},
    },
  });

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    const closed = once(server, "close");
    server.close();
    await closed;
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  await t.test("health is alive independently of PostgreSQL", async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: allowedOrigin },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), allowedOrigin);
    assert.ok(response.headers.get("x-request-id"));
    assert.deepEqual(await response.json(), {
      data: { service: "resolvedesk-api", status: "ok" },
    });
    assert.equal(checks, 0);
  });

  await t.test("readiness distinguishes missing, offline and online database", async () => {
    for (const status of ["not_configured", "down", "up"] as const) {
      databaseStatus = status;
      const response = await fetch(`${baseUrl}/api/v1/ready`);
      assert.equal(response.status, status === "up" ? 200 : 503);
      assert.equal(databaseResponse.parse(await response.json()).data.database, status);
    }
    assert.equal(checks, 3);
  });

  await t.test("invalid requests and missing routes use the error envelope", async () => {
    const invalidQuery = await fetch(`${baseUrl}/api/v1/health?unexpected=1`);
    assert.equal(invalidQuery.status, 400);
    const invalidBody = errorResponse.parse(await invalidQuery.json());
    assert.equal(invalidBody.error.code, "VALIDATION_ERROR");
    assert.equal(invalidBody.error.requestId, invalidQuery.headers.get("x-request-id"));

    const malformed = await fetch(`${baseUrl}/api/v1/health`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    assert.equal(errorResponse.parse(await malformed.json()).error.code, "INVALID_JSON");

    const missing = await fetch(`${baseUrl}/api/v1/missing`);
    assert.equal(missing.status, 404);
    assert.equal(errorResponse.parse(await missing.json()).error.code, "NOT_FOUND");
  });

  await t.test("browser writes reject an untrusted origin", async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      method: "POST",
      headers: { Origin: "https://untrusted.invalid" },
    });
    assert.equal(response.status, 403);
    assert.equal(errorResponse.parse(await response.json()).error.code, "ORIGIN_NOT_ALLOWED");
  });

  await t.test("logout clears both session cookies", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: "POST",
      headers: { Origin: allowedOrigin },
    });
    assert.equal(response.status, 200);
    const clearedCookies = response.headers.get("set-cookie") ?? "";
    assert.match(clearedCookies, /accessToken=/);
    assert.match(clearedCookies, /refreshToken=/);
  });
});

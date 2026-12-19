import { Pool } from "pg";
import { logger } from "./logger.js";

export type DatabaseStatus = "up" | "down" | "not_configured";

export interface Database {
  check(): Promise<DatabaseStatus>;
  close(): Promise<void>;
}

interface StartupDatabase extends Database {
  connect(): Promise<void>;
}

export class DatabaseConnectionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DatabaseConnectionError";
  }
}

function connectionError(error: unknown): DatabaseConnectionError {
  const rawCode =
    typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
  const code = typeof rawCode === "string" && /^[A-Z0-9_]{2,40}$/.test(rawCode)
    ? rawCode
    : undefined;
  const detail = error instanceof Error ? error.message : "";

  if (/unsupported startup parameter/i.test(detail)) {
    return new DatabaseConnectionError(
      "UNSUPPORTED_STARTUP_PARAMETER",
      "The PostgreSQL pooler rejected a connection option. Check the connection URL options.",
    );
  }

  if (code === "28P01" || code === "28000" || /password authentication failed/i.test(detail)) {
    return new DatabaseConnectionError(
      code ?? "AUTH_FAILED",
      "PostgreSQL rejected the credentials. Check DATABASE_URL.",
    );
  }

  if (code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return new DatabaseConnectionError(code, "The PostgreSQL host could not be resolved.");
  }

  if (code === "ECONNREFUSED") {
    return new DatabaseConnectionError(code, "The PostgreSQL host refused the connection.");
  }

  if (code === "ETIMEDOUT" || /timeout|timed out/i.test(detail)) {
    return new DatabaseConnectionError(
      "DB_TIMEOUT",
      "The PostgreSQL check timed out. Check the host, port, and network.",
    );
  }

  if (code && /CERT|TLS|SSL|SELF_SIGNED/.test(code)) {
    return new DatabaseConnectionError(code, "PostgreSQL TLS verification failed. Check the provider's TLS settings.");
  }

  return new DatabaseConnectionError(code ?? "DB_CONNECTION_FAILED", "The PostgreSQL connection check failed.");
}

export function createDatabase(connectionString?: string): StartupDatabase {
  if (!connectionString) {
    return {
      connect: async () => {
        throw new DatabaseConnectionError("DATABASE_URL_MISSING", "Set DATABASE_URL in the project .env file.");
      },
      check: async () => "not_configured",
      close: async () => {},
    };
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    query_timeout: 5_000,
  });

  pool.on("error", () => {
    logger.warn("postgres_idle_client_error");
  });

  async function connect(): Promise<void> {
    try {
      await pool.query("SELECT 1");
    } catch (error) {
      throw connectionError(error);
    }
  }

  return {
    connect,
    async check() {
      try {
        await connect();
        return "up";
      } catch {
        return "down";
      }
    },
    async close() {
      await pool.end();
    },
  };
}

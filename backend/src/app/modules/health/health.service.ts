import type { Database } from "../../lib/database.js";

export function createHealthService(database: Database) {
  return {
    liveness() {
      return { service: "resolvedesk-api", status: "ok" } as const;
    },
    async readiness() {
      const databaseStatus = await database.check();
      return {
        service: "resolvedesk-api",
        status: databaseStatus === "up" ? "ready" : "not_ready",
        database: databaseStatus,
      } as const;
    },
  };
}

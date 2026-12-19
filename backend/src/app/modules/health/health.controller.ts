import type { RequestHandler } from "express";
import type { createHealthService } from "./health.service.js";

export function createHealthController(service: ReturnType<typeof createHealthService>) {
  const liveness: RequestHandler = (_req, res) => {
    res.status(200).json({ data: service.liveness() });
  };

  const readiness: RequestHandler = async (_req, res) => {
    const result = await service.readiness();
    res.status(result.status === "ready" ? 200 : 503).json({ data: result });
  };

  return { liveness, readiness };
}

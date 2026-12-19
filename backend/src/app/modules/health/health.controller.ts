import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/send-response.js";
import type { createHealthService } from "./health.service.js";

export function createHealthController(service: ReturnType<typeof createHealthService>) {
  const liveness: RequestHandler = (_req, res) => {
    sendResponse(res, 200, service.liveness());
  };

  const readiness: RequestHandler = async (_req, res) => {
    const result = await service.readiness();
    sendResponse(res, result.status === "ready" ? 200 : 503, result);
  };

  return { liveness, readiness };
}

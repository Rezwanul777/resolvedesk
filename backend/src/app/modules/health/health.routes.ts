import { Router } from "express";
import { z } from "zod";
import type { Database } from "../../lib/database.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createHealthController } from "./health.controller.js";
import { createHealthService } from "./health.service.js";

const querySchema = z.object({ query: z.strictObject({}) });
const validateProbe = validateRequest(querySchema);

export function createHealthRoutes(database: Database): Router {
  const router = Router();
  const controller = createHealthController(createHealthService(database));

  router.get("/health", validateProbe, controller.liveness);
  router.get("/ready", validateProbe, controller.readiness);
  return router;
}

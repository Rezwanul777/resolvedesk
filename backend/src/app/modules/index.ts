import { Router } from "express";
import type { Database } from "../lib/database.js";
import { createHealthRoutes } from "./health/health.routes.js";

export function createApiRoutes(database: Database): Router {
  const router = Router();
  router.use(createHealthRoutes(database));
  return router;
}

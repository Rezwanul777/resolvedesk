import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { WorkspaceController } from "./workspace.controller.js";
import { CreateWorkspaceSchema } from "./workspace.validation.js";

const router = Router();

router.post(
  "/",
  auth(),
  validedRequest(CreateWorkspaceSchema),
  WorkspaceController.create,
);

export const WorkspaceRoutes = router;

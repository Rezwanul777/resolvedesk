import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { Role } from "../../../generated/prisma/enums.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { MANAGER_ROLES } from "../shared/workspace-access.js";
import { WorkspaceSettingsController } from "./workspace-settings.controller.js";
import { UpdateManagerSettingsSchema } from "./workspace-settings.validation.js";

const router = Router();
const managerAuth = auth(...MANAGER_ROLES);

router.get(
  "/mine",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  WorkspaceSettingsController.getMyWorkspaces,
);
router.get("/managed", managerAuth, WorkspaceSettingsController.getManagedWorkspaces);
router.get("/:workspaceId/manager-settings", managerAuth, WorkspaceSettingsController.getSettings);
router.patch(
  "/:workspaceId/manager-settings",
  managerAuth,
  validedRequest(UpdateManagerSettingsSchema),
  WorkspaceSettingsController.updateSettings,
);

export const WorkspaceSettingsRoutes = router;

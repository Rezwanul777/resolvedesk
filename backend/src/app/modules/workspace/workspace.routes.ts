import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { WorkspaceController } from "./workspace.controller.js";

const router = Router();

// Global routes (not workspace-scoped)
router.post("/workspaces", auth(), WorkspaceController.createWorkspace);
router.post("/invitations/accept", auth(), WorkspaceController.acceptInvitation);

// Workspace-scoped routes, mounted under /workspaces/:workspaceId
const workspaceRouter = Router({ mergeParams: true });
workspaceRouter.get("/settings", auth(), WorkspaceController.getSettings);
workspaceRouter.patch("/settings", auth(), WorkspaceController.updateSettings);
workspaceRouter.put("/routing/default", auth(), WorkspaceController.setDefaultRouting);
workspaceRouter.post("/join", auth(), WorkspaceController.joinWorkspace);
workspaceRouter.get("/members", auth(), WorkspaceController.listMembers);
workspaceRouter.put("/members/:memberId/roles", auth(), WorkspaceController.replaceMemberRoles);
workspaceRouter.patch("/members/:memberId", auth(), WorkspaceController.setMemberActive);
workspaceRouter.post("/invitations", auth(), WorkspaceController.createInvitation);
workspaceRouter.get("/teams", auth(), WorkspaceController.listTeams);
workspaceRouter.post("/teams", auth(), WorkspaceController.createTeam);
workspaceRouter.patch("/teams/:teamId", auth(), WorkspaceController.renameTeam);
workspaceRouter.get("/teams/:teamId/members", auth(), WorkspaceController.listTeamMembers);
workspaceRouter.put("/teams/:teamId/members/:memberId", auth(), WorkspaceController.upsertTeamMember);
workspaceRouter.delete("/teams/:teamId/members/:memberId", auth(), WorkspaceController.removeTeamMember);
workspaceRouter.get("/categories", auth(), WorkspaceController.listCategories);
workspaceRouter.post("/categories", auth(), WorkspaceController.createCategory);
workspaceRouter.patch("/categories/:categoryId", auth(), WorkspaceController.updateCategory);
workspaceRouter.put("/categories/:categoryId/routing", auth(), WorkspaceController.setCategoryRouting);

router.use("/workspaces/:workspaceId", workspaceRouter);

export const WorkspaceRoutes = router;
import type { Request } from "express";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import { requireWorkspaceAccess, type WorkspaceContext } from "../workspace/workspace.access.js";

export type Actor = WorkspaceContext & { customerView: boolean };
export async function actor(req: Request): Promise<Actor> {
  const workspaceId=z.uuid().parse(req.params.workspaceId);
  const view=z.enum(["customer","staff"]).optional().parse(req.query.view);
  const member=await requireWorkspaceAccess(workspaceId,req.user!.userId,null);
  const customerView=view==="customer" || (!view && member.roles.includes("CUSTOMER"));
  if ((customerView && !member.roles.includes("CUSTOMER")) ||
      (view==="staff" && !isStaff(member))) throw new AppError(403,"VIEW_FORBIDDEN","View unavailable.");
  return {...member,customerView};
}
export function isManager(user:WorkspaceContext) { return user.roles.includes("MANAGER"); }
export function isStaff(user:WorkspaceContext) { return isManager(user)||user.roles.includes("AGENT"); }
export function requireStaff(user:WorkspaceContext) {
  if (!isStaff(user)) throw new AppError(403,"STAFF_ACCESS_REQUIRED","Workspace staff required.");
}
export function workspaceBody(req:Request) {
  const workspaceId=z.uuid().parse(req.params.workspaceId);
  if(req.body?.workspaceId!==undefined && req.body.workspaceId!==workspaceId)
    throw new AppError(400,"WORKSPACE_MISMATCH","Use the workspace in the URL.");
  return {...req.body,workspaceId};
}

import type { Request, Response } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { catchAsync } from "../../utils/catchAsync.js";
import {
  requireRequestUser,
  requireWorkspaceAccess,
  STAFF_ROLES,
} from "./workspace.access.js";
import { parse } from "./workspace.validation.js";
import {
  acceptInvitationSchema,
  categoryIdParams,
  categoryRoutingSchema,
  createCategorySchema,
  createInvitationSchema,
  createTeamSchema,
  createWorkspaceSchema,
  listMembersQuery,
  listTeamsQuery,
  memberActiveSchema,
  memberIdParams,
  replaceMemberRolesSchema,
  routingDefaultSchema,
  teamIdParams,
  teamMemberParams,
  updateCategorySchema,
  updateSettingsSchema,
  updateTeamSchema,
  workspaceIdParams,
} from "./workspace.validation.js";
import * as WorkspaceService from "./workspace.service.js";

function sendData<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}

const ADMIN_ONLY: readonly Role[] = [Role.WORKSPACE_ADMIN];
const MANAGER_OR_ADMIN: readonly Role[] = [
  Role.MANAGER,
  Role.WORKSPACE_ADMIN,
];
const MANAGER_ONLY: readonly Role[] = [Role.MANAGER];

const createWorkspace = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const input = parse(createWorkspaceSchema, req.body);
  const workspace = await WorkspaceService.createWorkspace(user.userId, input);
  sendData(res, workspace, 201);
});

const getSettings = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_OR_ADMIN);
  sendData(res, await WorkspaceService.getSettings(workspaceId));
});

const updateSettings = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const input = parse(updateSettingsSchema, req.body);
  sendData(res, await WorkspaceService.updateSettings(workspaceId, input));
});

const setDefaultRouting = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_ONLY);
  const { teamId } = parse(routingDefaultSchema, req.body);
  sendData(res, await WorkspaceService.setDefaultRouting(workspaceId, teamId));
});

const joinWorkspace = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  sendData(res, await WorkspaceService.joinWorkspace(user.userId, workspaceId));
});

const listMembers = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_OR_ADMIN);
  const query = parse(listMembersQuery, req.query);
  const result = await WorkspaceService.listMembers(workspaceId, query);
  res.status(200).json(result);
});

const replaceMemberRoles = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, memberId } = parse(memberIdParams, req.params);
  const ctx = await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const { roles } = parse(replaceMemberRolesSchema, req.body);
  sendData(res, await WorkspaceService.replaceMemberRoles(ctx, memberId, roles));
});

const setMemberActive = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, memberId } = parse(memberIdParams, req.params);
  const ctx = await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const { active } = parse(memberActiveSchema, req.body);
  sendData(res, await WorkspaceService.setMemberActive(ctx, memberId, active));
});

const createInvitation = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  const ctx = await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const input = parse(createInvitationSchema, req.body);
  sendData(res, await WorkspaceService.createInvitation(ctx, input), 201);
});

const acceptInvitation = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { token } = parse(acceptInvitationSchema, req.body);
  sendData(res, await WorkspaceService.acceptInvitation(user.userId, token));
});

const listTeams = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, STAFF_ROLES);
  const query = parse(listTeamsQuery, req.query);
  const result = await WorkspaceService.listTeams(workspaceId, query);
  res.status(200).json(result);
});

const createTeam = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const { name } = parse(createTeamSchema, req.body);
  sendData(res, await WorkspaceService.createTeam(workspaceId, name), 201);
});

const renameTeam = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, teamId } = parse(teamIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  const { name } = parse(updateTeamSchema, req.body);
  sendData(res, await WorkspaceService.renameTeam(workspaceId, teamId, name));
});

const listTeamMembers = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, teamId } = parse(teamIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_OR_ADMIN);
  const memberships = await WorkspaceService.listTeamMembers(workspaceId, teamId);
  res.status(200).json({ data: memberships });
});

const upsertTeamMember = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, teamId, memberId } = parse(teamMemberParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  sendData(res, await WorkspaceService.upsertTeamMember(workspaceId, teamId, memberId));
});

const removeTeamMember = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, teamId, memberId } = parse(teamMemberParams, req.params);
  const ctx = await requireWorkspaceAccess(workspaceId, user.userId, ADMIN_ONLY);
  await WorkspaceService.removeTeamMember(ctx, teamId, memberId);
  res.status(204).end();
});

const listCategories = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, null);
  const categories = await WorkspaceService.listCategories(workspaceId);
  res.status(200).json({ data: categories });
});

const createCategory = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId } = parse(workspaceIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_ONLY);
  const { name } = parse(createCategorySchema, req.body);
  sendData(res, await WorkspaceService.createCategory(workspaceId, name), 201);
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, categoryId } = parse(categoryIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_ONLY);
  const input = parse(updateCategorySchema, req.body);
  sendData(res, await WorkspaceService.updateCategory(workspaceId, categoryId, input));
});

const setCategoryRouting = catchAsync(async (req: Request, res: Response) => {
  const user = requireRequestUser(req);
  const { workspaceId, categoryId } = parse(categoryIdParams, req.params);
  await requireWorkspaceAccess(workspaceId, user.userId, MANAGER_ONLY);
  const { teamId } = parse(categoryRoutingSchema, req.body);
  sendData(res, await WorkspaceService.setCategoryRouting(workspaceId, categoryId, teamId));
});

export const WorkspaceController = {
  createWorkspace,
  getSettings,
  updateSettings,
  setDefaultRouting,
  joinWorkspace,
  listMembers,
  replaceMemberRoles,
  setMemberActive,
  createInvitation,
  acceptInvitation,
  listTeams,
  createTeam,
  renameTeam,
  listTeamMembers,
  upsertTeamMember,
  removeTeamMember,
  listCategories,
  createCategory,
  updateCategory,
  setCategoryRouting,
};
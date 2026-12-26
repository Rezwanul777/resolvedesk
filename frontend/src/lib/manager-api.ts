import { request } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as mock from "@/lib/manager-mock";
import type { SavedReply } from "@/types/agent";
import type {
  BusinessSettings,
  Dashboard,
  DashboardFilters,
  DashboardPeriod,
  DeadlinePolicy,
  Invitation,
  InviteInput,
  ManagerCategory,
  MemberRow,
  SaveCategoryInput,
  SaveSavedReplyInput,
  SaveTeamInput,
  SettingsInput,
  StaffRole,
  TeamView,
} from "@/types/manager";

/**
 * Routes for the Manager, relative to /api/v1. ALL ARE ASSUMED: none exist in the backend yet
 * (see docs/backend-contract.md, "Stage 4"). Every route needs the caller to be a Manager of the
 * business, except the two invitation routes. Edit the paths and shapes here when the backend
 * differs; no screen needs to change.
 */
const ws = (id: string) => `/workspaces/${encodeURIComponent(id)}`;

export const getSettings = (id: string): Promise<BusinessSettings> =>
  USE_MOCK_API ? mock.getSettings(id) : request(`${ws(id)}/settings`);

export const updateSettings = (id: string, input: SettingsInput): Promise<BusinessSettings> =>
  USE_MOCK_API ? mock.updateSettings(id, input) : request(`${ws(id)}/settings`, { method: "PATCH", body: input });

export const listMembers = (id: string): Promise<MemberRow[]> =>
  USE_MOCK_API ? mock.listMembers(id) : request(`${ws(id)}/members`);

export const inviteMember = (id: string, input: InviteInput): Promise<MemberRow> =>
  USE_MOCK_API ? mock.inviteMember(id, input) : request(`${ws(id)}/members/invite`, { method: "POST", body: input });

export const changeMemberRole = (id: string, memberId: string, role: StaffRole): Promise<MemberRow> =>
  USE_MOCK_API
    ? mock.changeMemberRole(id, memberId, role)
    : request(`${ws(id)}/members/${encodeURIComponent(memberId)}`, { method: "PATCH", body: { role } });

export const removeMember = (id: string, memberId: string): Promise<void> =>
  USE_MOCK_API
    ? mock.removeMember(id, memberId)
    : request(`${ws(id)}/members/${encodeURIComponent(memberId)}`, { method: "DELETE" });

export const resendMemberInvite = (id: string, memberId: string): Promise<MemberRow> =>
  USE_MOCK_API
    ? mock.resendMemberInvite(id, memberId)
    : request(`${ws(id)}/members/${encodeURIComponent(memberId)}/resend-invite`, { method: "POST" });

export const listTeams = (id: string): Promise<TeamView[]> =>
  USE_MOCK_API ? mock.listTeams(id) : request(`${ws(id)}/teams`);

/** Create (no id) or update (with id). Returns the whole list. */
export const saveTeam = (id: string, input: SaveTeamInput): Promise<TeamView[]> =>
  USE_MOCK_API
    ? mock.saveTeam(id, input)
    : request(`${ws(id)}/teams${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: input,
      });

export const deleteTeam = (id: string, teamId: string): Promise<TeamView[]> =>
  USE_MOCK_API ? mock.deleteTeam(id, teamId) : request(`${ws(id)}/teams/${encodeURIComponent(teamId)}`, { method: "DELETE" });

/** The Manager's list includes hidden categories: GET /workspaces/:id/categories?include=all */
export const listManagerCategories = (id: string): Promise<ManagerCategory[]> =>
  USE_MOCK_API ? mock.listManagerCategories(id) : request(`${ws(id)}/categories`, { query: { include: "all" } });

export const saveCategory = (id: string, input: SaveCategoryInput): Promise<ManagerCategory[]> =>
  USE_MOCK_API
    ? mock.saveCategory(id, input)
    : request(`${ws(id)}/categories${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: input,
      });

export const getDeadlines = (id: string): Promise<DeadlinePolicy> =>
  USE_MOCK_API ? mock.getDeadlines(id) : request(`${ws(id)}/deadlines`);

export const saveDeadlines = (id: string, policy: DeadlinePolicy): Promise<DeadlinePolicy> =>
  USE_MOCK_API ? mock.saveDeadlines(id, policy) : request(`${ws(id)}/deadlines`, { method: "PUT", body: policy });

export const listSavedRepliesForManager = (id: string): Promise<SavedReply[]> =>
  USE_MOCK_API ? mock.listSavedRepliesForManager(id) : request(`${ws(id)}/saved-replies`);

export const saveSavedReply = (id: string, input: SaveSavedReplyInput): Promise<SavedReply[]> =>
  USE_MOCK_API
    ? mock.saveSavedReply(id, input)
    : request(`${ws(id)}/saved-replies${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: input,
      });

export const deleteSavedReply = (id: string, replyId: string): Promise<SavedReply[]> =>
  USE_MOCK_API
    ? mock.deleteSavedReply(id, replyId)
    : request(`${ws(id)}/saved-replies/${encodeURIComponent(replyId)}`, { method: "DELETE" });

export const getDashboard = (id: string, period: DashboardPeriod, filters: DashboardFilters = {}): Promise<Dashboard> =>
  USE_MOCK_API ? mock.getDashboard(id, period, filters) : request(`${ws(id)}/dashboard`, { query: { period, ...filters } });

export const getInvitation = (token: string): Promise<Invitation> =>
  USE_MOCK_API ? mock.getInvitation(token) : request(`/invitations/${encodeURIComponent(token)}`);

export const acceptInvitation = (token: string): Promise<Invitation> =>
  USE_MOCK_API ? mock.acceptInvitation(token) : request(`/invitations/${encodeURIComponent(token)}/accept`, { method: "POST" });
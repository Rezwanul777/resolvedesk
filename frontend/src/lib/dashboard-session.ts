export const demoRoles = ["Admin", "Manager", "Agent", "Customer"] as const;
export type DemoRole = (typeof demoRoles)[number];
export const isDemoRole = (value: string | null): value is DemoRole =>
  demoRoles.some((role) => role === value);

// This tab preference only chooses a sample UI. The API authorizes live access.
const key = "rd.sampleRole";
export function currentDemo() {
  const value = sessionStorage.getItem(key);
  return isDemoRole(value) ? value : null;
}
export function chooseDemo(role: DemoRole | null) {
  if (role) sessionStorage.setItem(key, role);
  else sessionStorage.removeItem(key);
}

type Space = { id: string; roles: string[] };
export function activeIndex(userId: string, spaces: Space[]) {
  const saved = sessionStorage.getItem("rd.workspace." + userId);
  return Math.max(
    0,
    spaces.findIndex((w) => w.id === saved),
  );
}
export function rememberWorkspace(
  userId: string,
  spaceId: string,
  asCustomer: boolean,
) {
  sessionStorage.setItem("rd.workspace." + userId, spaceId);
  sessionStorage.setItem(
    "rd.view." + userId + "." + spaceId,
    asCustomer ? "customer" : "staff",
  );
}
export function isCustomerView(userId: string, spaceId?: string) {
  return (
    sessionStorage.getItem("rd.view." + userId + "." + spaceId) === "customer"
  );
}
export function dashboardLabel(
  user: { id: string; role: string },
  spaces: Space[],
) {
  if (user.role === "ADMIN") return "Admin";
  const w = spaces[activeIndex(user.id, spaces)];
  if (!w) return "";
  const roles = w.roles;
  if (roles.includes("CUSTOMER") && isCustomerView(user.id, w.id))
    return "Customer";
  if (roles.includes("MANAGER")) return "Manager";
  if (roles.includes("AGENT")) return "Agent";
  if (roles.includes("CUSTOMER")) return "Customer";
  if (roles.includes("WORKSPACE_ADMIN")) return "Workspace Admin";
  return "";
}

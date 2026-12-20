import { Role } from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";

type QueryInput = Record<string, unknown>;

function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

function pageNumber(value: unknown, fallback: number, maximum: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.min(Math.max(parsed, 1), maximum) : fallback;
}

const getAllUsers = async (query: QueryInput) => {
  const page = pageNumber(query.page, 1, Number.MAX_SAFE_INTEGER);
  const limit = pageNumber(query.limit, 10, 100);
  const search = queryString(query.search);
  const roleValue = queryString(query.role);
  const role = Object.values(Role).find((candidate) => candidate === roleValue);
  const requestedSort = queryString(query.sortBy);
  const allowedSortFields = ["createdAt", "updatedAt", "email", "name"] as const;
  const sortBy =
    allowedSortFields.find((field) => field === requestedSort) ?? "createdAt";
  const sortOrder = query.sortOrder === "asc" ? "asc" : "desc";

  const where: Prisma.UserWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }
  if (role) where.role = role;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const updateUserRole = async (adminId: string, userId: string, role: Role) => {
  if (adminId === userId) {
    throw new Error("You cannot change your own role.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found.");

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      action: "UPDATE_USER_ROLE",
      entity: "USER",
      userId: adminId,
    },
  });

  return updatedUser;
};

const getDashboardStats = async () => {
  const [totalUsers, customers, agents, managers, admins] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: Role.CUSTOMER } }),
    prisma.user.count({ where: { role: Role.AGENT } }),
    prisma.user.count({ where: { role: Role.MANAGER } }),
    prisma.user.count({ where: { role: Role.ADMIN } }),
  ]);

  return {
    users: { total: totalUsers, customers, agents, managers, admins },
  };
};

const getAuditLogs = async (query: QueryInput) => {
  const page = pageNumber(query.page, 1, Number.MAX_SAFE_INTEGER);
  const limit = pageNumber(query.limit, 10, 100);
  const action = queryString(query.action);
  const where: Prisma.AuditLogWhereInput = action
    ? { action: { contains: action, mode: "insensitive" } }
    : {};

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data: logs,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const AdminService = {
  getAllUsers,
  updateUserRole,
  getDashboardStats,
  getAuditLogs,
};

import express from "express";
import { AdminController } from "./admin.controller.js";
import { AdminValidation } from "./admin.validation.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";

const router = express.Router();


// ========================================
// Get All Users
// ========================================

router.get(
  "/users",
  auth(Role.ADMIN),
  AdminController.getAllUsers
);


// ========================================
// Update User Role
// ========================================

router.patch(
  "/users/:id/role",
  auth(Role.ADMIN),
  validedRequest(
    AdminValidation.updateUserRoleValidationSchema
  ),
  AdminController.updateUserRole
);


// ========================================
// Dashboard Statistics
// ========================================

router.get(
  "/dashboard-stats",
  auth(Role.ADMIN),
  AdminController.getDashboardStats
);


// ========================================
// Audit Logs
// ========================================

router.get(
  "/audit-logs",
  auth(Role.ADMIN),
  AdminController.getAuditLogs
);


export const AdminRoutes = router;


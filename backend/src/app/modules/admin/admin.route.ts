import express from "express";
import { AdminController } from "./admin.controller.js";
import { AdminValidation } from "./admin.validation.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";

const router = express.Router();


router.get(
  "/users",
  auth(Role.ADMIN),
  AdminController.getAllUsers
);


router.patch(
  "/users/:id/role",
  auth(Role.ADMIN),
  validedRequest(
    AdminValidation.updateUserRoleValidationSchema
  ),
  AdminController.updateUserRole
);

router.get(
  "/dashboard-stats",
  auth(Role.ADMIN),
  AdminController.getDashboardStats
);


router.get(
  "/audit-logs",
  auth(Role.ADMIN),
  AdminController.getAuditLogs
);


export const AdminRoutes = router;


import { Router } from "express";
import { UserController } from "./user.controller.js";
import { upload } from "../../lib/multer.js";
import { auth } from "../../middleware/checkAuth.js";
import { Role } from "../../../generated/prisma/enums.js";

const router = Router();

router.patch("/profile-image",
    auth(Role.ADMIN, Role.MANAGER, Role.AGENT, Role.CUSTOMER)
    , upload.single("profileImage"), UserController.uploadProfileImage);

export const UserRoutes = router;
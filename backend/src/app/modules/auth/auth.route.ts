import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { AuthController } from "./auth.controller.js";
import {
  ForgotPasswordZodSchema,
  LoginZodSchema,
  PatienRegistrationZodSchema,
  userEmailVerifyZodSchema,
  ResetPasswordZodSchema,
} from "./authValidation.js";
import { validedRequest } from "../../middleware/validedRequest.js";

const router = Router();


router.post("/register",
	validedRequest(PatienRegistrationZodSchema),
	 AuthController.registeruser);

router.post("/verify-email",
	validedRequest(userEmailVerifyZodSchema),
	 AuthController.verifyuserEmail);
router.post("/login",
	validedRequest(LoginZodSchema),
	AuthController.loginUser);
router.get(
	"/me",
	auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
	AuthController.getMe,
);
router.post("/logout", AuthController.logout);
router.post("/refresh-token", AuthController.refreshToken);
router.post("/google", AuthController.googleLogin);
router.post("/forgot-password",
	validedRequest(ForgotPasswordZodSchema),
	AuthController.forgotPassword);
router.post("/reset-password",
	validedRequest(ResetPasswordZodSchema),
	AuthController.resetPassword)

export const AuthRoutes = router;

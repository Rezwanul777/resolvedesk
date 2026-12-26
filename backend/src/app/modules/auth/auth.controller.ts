import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { AuthService } from "./auth.service.js";
import config from "../../config/index.js";

const ACCESS_TOKEN_MAX_AGE = 1000 * 60 * 60 * 24;
const REFRESH_TOKEN_MAX_AGE = 1000 * 60 * 60 * 24 * 7;

function sessionCookieOptions(maxAge: number) {
	const secure = config.node_env === "production";
	const sameSite: "none" | "lax" = secure ? "none" : "lax";
	return { httpOnly: true, secure, sameSite, maxAge, path: "/" };
}

function setSessionCookies(res: Response, accessToken: string, refreshToken: string): void {
	res.cookie("accessToken", accessToken, sessionCookieOptions(ACCESS_TOKEN_MAX_AGE));
	res.cookie("refreshToken", refreshToken, sessionCookieOptions(REFRESH_TOKEN_MAX_AGE));
}

function clearSessionCookies(res: Response): void {
	const secure = config.node_env === "production";
	const sameSite: "none" | "lax" = secure ? "none" : "lax";
	const options = { httpOnly: true, secure, sameSite, path: "/" };
	res.clearCookie("accessToken", options);
	res.clearCookie("refreshToken", options);
}
const registeruser = catchAsync(async (req: Request, res: Response) => {

	const payload = req.body;
	
	await AuthService.registerUser(payload);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message: "Verification OTP Sent",
		data: null
	});
});

const verifyuserEmail = catchAsync(async (req: Request, res: Response) => {
	
	const payload = req.body; 
	const result = await AuthService.verifyUserEmail(payload);

	const { accessToken, refreshToken, user } = result;

	setSessionCookies(res, accessToken, refreshToken);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message: "user registered successfully",
		data: {
			accessToken,
			refreshToken,
			user,
		},
	});
});

const loginUser = catchAsync(async (req: Request, res: Response) => {
	const payload = req.body;
	const result = await AuthService.loginUser(payload);
	const { accessToken, refreshToken, user } = result;

	setSessionCookies(res, accessToken, refreshToken);

	res.status(httpStatus.OK).json({
		success: true,
		statusCode: httpStatus.OK,
		message: "User logged in successfully",
		data: { accessToken, refreshToken },
		user,
	});
});

const getMe = catchAsync(async (req: Request, res: Response) => {
	const user = req.user;

	if (!user) {
		throw new Error("User information is missing in the request");
	}

	const result = await AuthService.getMe(user);
	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "User profile fetched successfully",
		data: result,
	});
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
	if (!req.cookies.refreshToken) {
		throw new Error("Refresh token is missing");
	}
	const result = await AuthService.refreshToken(req.cookies.refreshToken);
	const { accessToken, refreshToken: newRefreshToken } = result;

	setSessionCookies(res, accessToken, newRefreshToken);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "New tokens generated successfully",
		data: {
			accessToken,
			refreshToken: newRefreshToken,
		},
	});
});

const googleLogin = catchAsync(async (req: Request, res: Response) => {
	const payload = req.body;
	const result = await AuthService.googleLogin(payload);
	const { accessToken, refreshToken } = result;

	setSessionCookies(res, accessToken, refreshToken);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "User logged in successfully",
		data: {
			accessToken,
			refreshToken,
		},
	});
});

const forgotPassword = catchAsync(async (req: Request, res: Response) => {
	const payload= req.body;
	await AuthService.forgotPassword(payload)

	

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: `OTP Sent To Email : ${payload.email}`,
		data: null
	});
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
	const payload= req.body;
	await AuthService.resetPassword(payload)

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Password Change successfully",
		data: null,
	});
});

const logout = catchAsync(async (_req: Request, res: Response) => {
	clearSessionCookies(res);
	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "User logged out successfully",
		data: null,
	});
});

export const AuthController = {
	registeruser,
	verifyuserEmail,
	loginUser,
	getMe,
	refreshToken,
	googleLogin,
	forgotPassword,
	resetPassword,
	logout,
};

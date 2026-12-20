import nodemailer, { type SendMailOptions } from "nodemailer";
import { AppError } from "../utils/app-error.js";
import { logger } from "./logger.js";

function smtpErrorFields(error: unknown): {
  smtpCode?: string;
  smtpCommand?: string;
  smtpResponseCode?: number;
} {
  if (typeof error !== "object" || error === null) return {};

  return {
    smtpCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
    smtpCommand:
      "command" in error && typeof error.command === "string" ? error.command : undefined,
    smtpResponseCode:
      "responseCode" in error && typeof error.responseCode === "number"
        ? error.responseCode
        : undefined,
  };
}

export const transporter = {
  async sendMail(options: SendMailOptions) {
    const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const user = process.env.SMTP_USER?.trim();
    const password = process.env.SMTP_PASSWORD;

    if (!user || !password) {
      throw new AppError(
        503,
        "EMAIL_SERVICE_UNAVAILABLE",
        "Configure SMTP_USER and SMTP_PASSWORD in .env to send email.",
      );
    }

    const port = Number(process.env.SMTP_PORT ?? 587);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("SMTP_PORT must be a valid TCP port.");
    }

    const client = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass: password },
    });

    try {
      return await client.sendMail(options);
    } catch (error) {
      logger.error("smtp_send_failed", smtpErrorFields(error));
      throw new AppError(
        503,
        "EMAIL_DELIVERY_FAILED",
        "Email delivery failed. Check the SMTP host and credentials.",
      );
    }
  },
};

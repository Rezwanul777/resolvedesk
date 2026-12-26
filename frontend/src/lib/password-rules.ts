import { z } from "zod";

/** The backend's password rules (authValidation.ts): 8-20 characters with upper, lower, number and !@#$%^&*. */
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(20, "Use at most 20 characters.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[0-9]/, "Add a number.")
  .regex(/[!@#$%^&*]/, "Add a special character (!@#$%^&*).");
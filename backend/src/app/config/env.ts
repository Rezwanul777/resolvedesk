import { config as loadDotenv } from "dotenv";
import { z } from "zod";

function isPostgresUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "postgres:" || url.protocol === "postgresql:") &&
      Boolean(url.hostname && url.pathname.startsWith("/") && url.pathname.length > 1)
    );
  } catch {
    return false;
  }
}

function isWebOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      value === url.origin
    );
  } catch {
    return false;
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().trim().min(1).default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  APP_ORIGIN: z
    .string()
    .trim()
    .refine(isWebOrigin, "Use an HTTP(S) origin without a path or trailing slash.")
    .default("http://localhost:3000"),
  DATABASE_URL: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().refine(isPostgresUrl, "Use a PostgreSQL TCP URL.").optional(),
  ),
});

export type Env = z.output<typeof envSchema>;

export function readEnv(source: NodeJS.ProcessEnv): Env {
  const parsed = envSchema.safeParse(source);
  if (parsed.success) return parsed.data;

  const invalidKeys = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`Invalid environment settings: ${invalidKeys.join(", ")}`);
}

export function loadEnv(): Env {
  loadDotenv({ quiet: true });
  return readEnv(process.env);
}

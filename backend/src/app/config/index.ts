import { config as loadDotenv } from "dotenv";

loadDotenv({ quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} must be set in the .env file before using this feature.`);
  }
  return value;
}

const config = {
  get node_env(): string {
    return process.env.NODE_ENV ?? "development";
  },
  get jwt_access_secret(): string {
    return required("JWT_ACCESS_SECRET");
  },
  get jwt_refresh_secret(): string {
    return required("JWT_REFRESH_SECRET");
  },
  get jwt_access_expires_in(): number {
    return durationSeconds("JWT_ACCESS_EXPIRES_IN", 900);
  },
  get jwt_refresh_expires_in(): number {
    return durationSeconds("JWT_REFRESH_EXPIRES_IN", 604800);
  },
  get bcrypt_salt_rounds(): number {
    const rounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
    if (!Number.isInteger(rounds) || rounds < 4 || rounds > 31) {
      throw new Error("BCRYPT_SALT_ROUNDS must be an integer between 4 and 31.");
    }
    return rounds;
  },
  get google_client_id(): string {
    return required("GOOGLE_CLIENT_ID");
  },
  get email_sender(): string {
    return required("EMAIL_SENDER");
  },
  get admin_name(): string {
    return required("SUPER_ADMIN_NAME");
  },
  get admin_email(): string {
    return required("SUPER_ADMIN_EMAIL");
  },
  get admin_password(): string {
    return required("SUPER_ADMIN_PASSWORD");
  },
  get redis_url(): string | undefined {
    return process.env.REDIS_URL?.trim() || undefined;
  },
};

function durationSeconds(name: string, fallback: number): number {
  const value = process.env[name]?.trim();
  if (!value) return fallback;

  const numericSeconds = /^\d+$/.test(value) ? Number(value) : undefined;
  if (numericSeconds !== undefined) {
    if (Number.isSafeInteger(numericSeconds) && numericSeconds > 0) {
      return numericSeconds;
    }
    throw new Error(`${name} must be a positive duration.`);
  }

  const match = /^(\d+)(s|m|h|d|w|y)$/i.exec(value);
  if (!match) {
    throw new Error(`${name} must be seconds or a duration such as 15m or 7d.`);
  }

  const amountText = match[1];
  const unit = match[2];
  if (!amountText || !unit) {
    throw new Error(`${name} must be a positive duration.`);
  }
  const amount = Number(amountText);
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
    w: 7 * 24 * 60 * 60,
    y: 365 * 24 * 60 * 60,
  };
  const multiplier = multipliers[unit.toLowerCase()];
  if (!multiplier) {
    throw new Error(`${name} must be a positive duration.`);
  }
  const seconds = amount * multiplier;
  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error(`${name} must be a positive duration.`);
  }
  return seconds;
}

export default config;

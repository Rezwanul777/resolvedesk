import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});

export const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Prisma adapter expects timestamptz results in UTC. Keep workspace display local.
  onConnect: async client => { await client.query("SET TIME ZONE 'UTC'"); },
  max: 5,
});

export const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

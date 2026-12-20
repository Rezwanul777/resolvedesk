import bcrypt from "bcryptjs";
import { Role } from "../../generated/prisma/enums.js";
import { prisma } from "../lib/prisma.js";
import config from "../config/index.js";

export const seedAdmin = async () => {
  const adminSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    createdAt: true,
  } as const;
  const existingAdmin = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
    select: adminSelect,
  });

  if (existingAdmin) {
    return { created: false, admin: existingAdmin };
  }

  const name = config.admin_name;
  const email = config.admin_email;
  const password = config.admin_password;
  const hashedPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: Role.ADMIN,
      needPasswordChange: false,
      emailVerified: true,
    },
    select: adminSelect,
  });

  return { created: true, admin };
};

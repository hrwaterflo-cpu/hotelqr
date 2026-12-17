/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

async function main() {
  const username = String(process.env.BOOTSTRAP_ADMIN_USERNAME || "").trim().toLowerCase();
  const password = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || "");
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error("Set BOOTSTRAP_ADMIN_USERNAME (3-40 chars: a-z, 0-9, dot, underscore, hyphen).");
  }
  if (password.length < 12) {
    throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD to at least 12 characters.");
  }

  const prisma = new PrismaClient();
  try {
    const existingAdmin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
    if (existingAdmin) throw new Error("A Super Admin already exists. Bootstrap is one-time and will not overwrite it.");
    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) throw new Error("That username is already in use.");
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({ data: { username, passwordHash, role: "SUPER_ADMIN", isActive: true } });
    process.stdout.write(`Created Super Admin: ${username}\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message || error}\n`);
  process.exitCode = 1;
});

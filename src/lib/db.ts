import { PrismaClient } from "@prisma/client";

// Prisma Client must only be instantiated on the server.
// The singleton avoids exhausting database connections during dev hot reloads.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

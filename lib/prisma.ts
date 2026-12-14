import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "./generated/prisma/client";
import dotenv from "dotenv";

dotenv.config();

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaCtor?: typeof PrismaClient;
};

function hasAllPrismaDelegates(
  client: PrismaClient | undefined,
): client is PrismaClient {
  if (!client) return false;
  const record = client as unknown as Record<string, unknown>;
  return Object.values(Prisma.ModelName).every((modelName) => {
    const delegateKey =
      modelName.charAt(0).toLowerCase() + modelName.slice(1);
    return record[delegateKey] !== undefined;
  });
}

function createPrismaClient() {
  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

const isCurrentClient =
  globalForPrisma.prismaCtor === PrismaClient &&
  hasAllPrismaDelegates(globalForPrisma.prisma);

if (globalForPrisma.prisma && !isCurrentClient) {
  void globalForPrisma.prisma.$disconnect().catch(() => undefined);
}

export const prisma = isCurrentClient
  ? globalForPrisma.prisma!
  : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaCtor = PrismaClient;
}

export default prisma;

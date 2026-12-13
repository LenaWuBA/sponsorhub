import { PrismaClient } from "@prisma/client";

async function main() {
  const prisma = new PrismaClient();
  const [sponsors, agreements, benefits, fulfillments] = await Promise.all([
    prisma.sponsor.count(),
    prisma.agreement.count(),
    prisma.benefit.count(),
    prisma.fulfillment.count(),
  ]);
  console.log({ sponsors, agreements, benefits, fulfillments });
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

require("dotenv/config");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  await prisma.$transaction(async (tx) => {
    const survey = await tx.survey.create({
      data: { title: "AYNIK database verification" },
    });
    const found = await tx.survey.findUniqueOrThrow({
      where: { id: survey.id },
    });
    if (found.status !== "DRAFT") throw new Error("Unexpected default status");
    await tx.survey.delete({ where: { id: survey.id } });
  });
  console.log("PostgreSQL + Prisma: create/read/delete transaction passed.");
}
main()
  .catch(() => {
    console.error("Database check failed. Check PostgreSQL and migrations.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

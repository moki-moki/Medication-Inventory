import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: { email: "admin@example.com", name: "Jon Admin", role: "ADMIN" },
  });

  const nurse = await prisma.user.upsert({
    where: { email: "nurse@example.com" },
    update: {},
    create: { email: "nurse@example.com", name: "Bob Nurse", role: "NURSE" },
  });

  const witness = await prisma.user.upsert({
    where: { email: "witness@example.com" },
    update: {},
    create: {
      email: "witness@example.com",
      name: "Carl Witness",
      role: "WITNESS",
    },
  });

  console.log("Users seeded:", {
    admin: admin.id,
    nurse: nurse.id,
    witness: witness.id,
  });

  const medications = await Promise.all([
    prisma.medication.upsert({
      where: { name: "Morphine Sulfate" },
      update: {},
      create: { name: "Morphine Sulfate", schedule: "II", unit: "mg", stockQty: 100 },
    }),
    prisma.medication.upsert({
      where: { name: "Fentanyl" },
      update: {},
      create: { name: "Fentanyl", schedule: "II", unit: "mcg", stockQty: 50 },
    }),
    prisma.medication.upsert({
      where: { name: "Hydrocodone" },
      update: {},
      create: { name: "Hydrocodone", schedule: "III", unit: "mg", stockQty: 200 },
    }),
    prisma.medication.upsert({
      where: { name: "Diazepam" },
      update: {},
      create: { name: "Diazepam", schedule: "IV", unit: "mg", stockQty: 150 },
    }),
    prisma.medication.upsert({
      where: { name: "Pregabalin" },
      update: {},
      create: { name: "Pregabalin", schedule: "V", unit: "mg", stockQty: 300 },
    }),
  ]);

  console.log(
    "Medications seeded:",
    medications.map((m) => m.name),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

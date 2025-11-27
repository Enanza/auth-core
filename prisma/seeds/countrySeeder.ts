// prisma/seeds/countrySeeder.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export async function countrySeeder() {
  await prisma.country.createMany({
    data: [
      { name: "Angola", iso_code: "AGO", phone_code: "+244" },
      { name: "Brasil", iso_code: "BRA", phone_code: "+55" },
      { name: "Portugal", iso_code: "PRT", phone_code: "+351" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Countries seeded com sucesso!");
}
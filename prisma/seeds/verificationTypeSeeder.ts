import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export async function verificationTypeSeeder() {
  await prisma.verificationType.createMany({
    data: [
      { name: "email" },
      { name: "sms" },
      { name: "whatsapp" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Verification types criados!");
}
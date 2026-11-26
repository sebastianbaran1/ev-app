import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const chargers = [
    {
      code: "EVH-01",
      name: "VoltPoint Kazimierz - stanowisko 1",
      location: "Bocheńska 3, 31-061 Kraków",
      powerKw: 150,
    },
    {
      code: "EVH-02",
      name: "VoltPoint Kazimierz - stanowisko 2",
      location: "Bocheńska 3, 31-061 Kraków",
      powerKw: 50,
    },
    {
      code: "EVH-03",
      name: "EcoHub Dębniki",
      location: "Skwerowa 34, 30-317 Kraków",
      powerKw: 22,
    },
    {
      code: "EVH-04",
      name: "PowerGrid Bronowice",
      location: "Stanisława Przybyszewskiego 22, 30-128 Kraków",
      powerKw: 150,
    },
    {
      code: "EVH-05",
      name: "RapidVolt Grzegórzki",
      location: "Przy Rondzie 7, 31-547 Kraków",
      powerKw: 50,
    },
  ];
  for (const charger of chargers) {
    await prisma.charger.upsert({
      where: { code: charger.code },
      update: {},
      create: charger,
    });
  }

  console.log(`Seed completed: ${chargers.length} chargers ready.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

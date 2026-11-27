import prisma from "../config/db.js";

export async function getAllChargers() {
  return prisma.charger.findMany({
    orderBy: { code: "asc" },
  });
}

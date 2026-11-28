import prisma, { Prisma } from "../config/db.js";

const ONE_HOUR_MS = 60 * 60 * 1000;

export async function getAllReservations(chargerId?: string) {
  return prisma.reservation.findMany({
    where: chargerId ? { chargerId } : undefined,
    include: { charger: true },
    orderBy: { startTime: "asc" },
  });
}

export async function createReservation(input: {
  chargerId: string;
  startTime: Date;
  durationHours: number;
}) {
  const { chargerId, startTime, durationHours } = input;

  if (startTime.getTime() < Date.now()) {
    return {
      ok: false as const,
      status: 400,
      error: "Rezerwacja nie może zaczynać się w przeszłości",
    };
  }

  const endTime = new Date(startTime.getTime() + durationHours * ONE_HOUR_MS);

  return prisma.$transaction(
    async (tx) => {
      const charger = await tx.charger.findUnique({
        where: { id: chargerId },
      });

      if (!charger) {
        return {
          ok: false as const,
          status: 404,
          error: "Nie znaleziono wybranej ładowarki",
        };
      }

      const overlapping = await tx.reservation.findFirst({
        where: {
          chargerId,
          startTime: { lt: endTime },
          endTime: { gt: startTime },
        },
      });

      if (overlapping) {
        return {
          ok: false as const,
          status: 409,
          error: "Ta ładowarka jest już zarezerwowana w wybranym terminie",
        };
      }

      const reservation = await tx.reservation.create({
        data: {
          chargerId,
          startTime,
          endTime,
        },
        include: { charger: true },
      });

      return { ok: true as const, data: reservation };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

export async function cancelReservation(id: string) {
  const existing = await prisma.reservation.findUnique({
    where: { id },
  });

  if (!existing) {
    return {
      ok: false as const,
      status: 404,
      error: "Nie znaleziono rezerwacji",
    };
  }

  await prisma.reservation.delete({
    where: { id },
  });

  return { ok: true as const, data: existing };
}

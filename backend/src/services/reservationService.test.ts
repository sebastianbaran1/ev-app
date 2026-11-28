import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cancelReservation,
  createReservation,
  getAllReservations,
} from "./reservationService.js";

const { txMock, prismaMock } = vi.hoisted(() => {
  const txMock = {
    charger: {
      findUnique: vi.fn(),
    },
    reservation: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  };

  const prismaMock = {
    reservation: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  return { txMock, prismaMock };
});

vi.mock("../config/db.js", () => ({
  default: prismaMock,
  Prisma: {
    TransactionIsolationLevel: {
      Serializable: "Serializable",
    },
  },
}));

const sampleCharger = {
  id: "charger-1",
  code: "EVH-01",
  name: "VoltPoint Kazimierz",
  location: "Kraków",
  powerKw: 150,
};

describe("reservationService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
    vi.resetAllMocks();

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => Promise<unknown>) =>
        callback(txMock),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("getAllReservations", () => {
    it("fetches all reservations sorted by startTime when no filter is provided", async () => {
      prismaMock.reservation.findMany.mockResolvedValue([]);

      await getAllReservations();

      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: undefined,
        include: { charger: true },
        orderBy: { startTime: "asc" },
      });
    });

    it("filters reservations by chargerId when provided", async () => {
      prismaMock.reservation.findMany.mockResolvedValue([]);

      await getAllReservations("charger-1");

      expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
        where: { chargerId: "charger-1" },
        include: { charger: true },
        orderBy: { startTime: "asc" },
      });
    });
  });

  describe("createReservation", () => {
    it("returns 400 and skips transaction when startTime is in the past", async () => {
      const result = await createReservation({
        chargerId: "charger-1",
        startTime: new Date("2026-11-28T11:59:00Z"),
        durationHours: 2,
      });

      expect(result).toEqual({
        ok: false,
        status: 400,
        error: "Rezerwacja nie może zaczynać się w przeszłości",
      });
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it("returns 404 when the charger does not exist", async () => {
      txMock.charger.findUnique.mockResolvedValue(null);

      const result = await createReservation({
        chargerId: "missing-charger",
        startTime: new Date("2026-11-28T14:00:00Z"),
        durationHours: 2,
      });

      expect(result).toEqual({
        ok: false,
        status: 404,
        error: "Nie znaleziono wybranej ładowarki",
      });
      expect(txMock.reservation.findFirst).not.toHaveBeenCalled();
      expect(txMock.reservation.create).not.toHaveBeenCalled();
    });

    it("returns 409 when an overlapping reservation exists", async () => {
      const startTime = new Date("2026-11-28T14:00:00Z");
      const expectedEndTime = new Date("2026-11-28T16:00:00Z");

      txMock.charger.findUnique.mockResolvedValue(sampleCharger);
      txMock.reservation.findFirst.mockResolvedValue({
        id: "existing-res",
        chargerId: "charger-1",
        startTime: new Date("2026-11-28T15:00:00Z"),
        endTime: new Date("2026-11-28T17:00:00Z"),
      });

      const result = await createReservation({
        chargerId: "charger-1",
        startTime,
        durationHours: 2,
      });

      expect(txMock.reservation.findFirst).toHaveBeenCalledWith({
        where: {
          chargerId: "charger-1",
          startTime: { lt: expectedEndTime },
          endTime: { gt: startTime },
        },
      });
      expect(result).toEqual({
        ok: false,
        status: 409,
        error: "Ta ładowarka jest już zarezerwowana w wybranym terminie",
      });
      expect(txMock.reservation.create).not.toHaveBeenCalled();
    });

    it("creates a reservation with calculated endTime in a Serializable transaction", async () => {
      const startTime = new Date("2026-11-28T14:00:00Z");
      const expectedEndTime = new Date("2026-11-28T17:00:00Z");
      const created = {
        id: "res-1",
        chargerId: "charger-1",
        startTime,
        endTime: expectedEndTime,
        charger: sampleCharger,
      };

      txMock.charger.findUnique.mockResolvedValue(sampleCharger);
      txMock.reservation.findFirst.mockResolvedValue(null);
      txMock.reservation.create.mockResolvedValue(created);

      const result = await createReservation({
        chargerId: "charger-1",
        startTime,
        durationHours: 3,
      });

      expect(prismaMock.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        { isolationLevel: "Serializable" },
      );
      expect(txMock.reservation.create).toHaveBeenCalledWith({
        data: {
          chargerId: "charger-1",
          startTime,
          endTime: expectedEndTime,
        },
        include: { charger: true },
      });
      expect(result).toEqual({
        ok: true,
        data: created,
      });
    });
  });

  describe("cancelReservation", () => {
    it("returns 404 and does not delete when reservation does not exist", async () => {
      prismaMock.reservation.findUnique.mockResolvedValue(null);

      const result = await cancelReservation("missing-id");

      expect(result).toEqual({
        ok: false,
        status: 404,
        error: "Nie znaleziono rezerwacji",
      });
      expect(prismaMock.reservation.delete).not.toHaveBeenCalled();
    });

    it("deletes and returns the existing reservation", async () => {
      const existing = {
        id: "res-1",
        chargerId: "charger-1",
        startTime: new Date("2026-11-28T14:00:00Z"),
        endTime: new Date("2026-11-28T16:00:00Z"),
      };

      prismaMock.reservation.findUnique.mockResolvedValue(existing);
      prismaMock.reservation.delete.mockResolvedValue(existing);

      const result = await cancelReservation("res-1");

      expect(prismaMock.reservation.delete).toHaveBeenCalledWith({
        where: { id: "res-1" },
      });
      expect(result).toEqual({
        ok: true,
        data: existing,
      });
    });
  });
});

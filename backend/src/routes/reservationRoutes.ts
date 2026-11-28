import { Router } from "express";
import { z } from "zod";
import {
  cancelReservation,
  createReservation,
  getAllReservations,
} from "../services/reservationService.js";

const router = Router();

const reservationQuerySchema = z.object({
  chargerId: z.uuid("Nieprawidłowy identyfikator ładowarki").optional(),
});

const reservationIdSchema = z.object({
  id: z.uuid("Nieprawidłowy identyfikator rezerwacji"),
});

const createReservationSchema = z.object({
  chargerId: z.uuid("Nieprawidłowy identyfikator ładowarki"),
  startTime: z.iso
    .datetime({
      offset: true,
      error: "Nieprawidłowy format daty rozpoczęcia",
    })
    .transform((val) => new Date(val)),
  durationHours: z
    .number()
    .int("Czas trwania musi być liczbą całkowitą")
    .min(1, "Czas trwania musi wynosić co najmniej 1 godzinę")
    .max(6, "Czas trwania nie może przekraczać 6 godzin"),
});

router.get("/reservations", async (req, res) => {
  const { chargerId } = reservationQuerySchema.parse(req.query);
  const reservations = await getAllReservations(chargerId);
  res.json({ reservations });
});

router.post("/reservations", async (req, res) => {
  const parsed = createReservationSchema.parse(req.body);
  const result = await createReservation(parsed);

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(201).json({ reservation: result.data });
});

router.delete("/reservations/:id", async (req, res) => {
  const { id } = reservationIdSchema.parse(req.params);
  const result = await cancelReservation(id);

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json({
    message: "Rezerwacja została anulowana",
    reservation: result.data,
  });
});

export default router;

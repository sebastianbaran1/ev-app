import { Router } from "express";
import { z } from "zod";
import {
  cancelReservation,
  createReservation,
  getAllReservations,
} from "../services/reservationService.js";

const router = Router();

const reservationQuerySchema = z.object({
  chargerId: z.uuid("Invalid charger ID").optional(),
});

const reservationIdSchema = z.object({
  id: z.uuid("Invalid reservation ID"),
});

const createReservationSchema = z.object({
  chargerId: z.uuid("Invalid charger ID"),
  startTime: z.iso
    .datetime({
      offset: true,
      error: "startTime must be a valid ISO 8601 date with timezone",
    })
    .transform((val) => new Date(val)),
  durationHours: z
    .number()
    .int("Duration must be a whole number")
    .min(1, "Duration must be at least 1 hour")
    .max(6, "Duration cannot exceed 6 hours"),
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

  res.json({ message: "Reservation cancelled", reservation: result.data });
});

export default router;

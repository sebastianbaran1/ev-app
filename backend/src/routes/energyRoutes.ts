import { Router } from "express";
import { z } from "zod";
import { getEnergyMix } from "../services/energyService.js";
import { getOptimalChargingWindow } from "../services/chargingWindowService.js";

const router = Router();

const chargingWindowQuerySchema = z.object({
  hours: z.coerce
    .number()
    .int("Hours must be a whole number")
    .min(1, "Hours must be at least 1")
    .max(6, "Hours cannot exceed 6"),
});

router.get("/energy-mix", async (_req, res) => {
  const data = await getEnergyMix();
  res.json(data);
});

router.get("/charging-window", async (req, res) => {
  const { hours } = chargingWindowQuerySchema.parse(req.query);
  const data = await getOptimalChargingWindow(hours);
  res.json(data);
});

export default router;

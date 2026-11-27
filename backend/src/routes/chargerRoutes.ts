import { Router } from "express";
import { getAllChargers } from "../services/chargerService.js";

const router = Router();

router.get("/chargers", async (_req, res) => {
  const chargers = await getAllChargers();
  res.json({ chargers });
});

export default router;

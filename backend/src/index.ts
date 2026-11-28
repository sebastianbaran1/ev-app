import "dotenv/config";
import express from "express";
import cors from "cors";
import energyRoutes from "./routes/energyRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import chargerRoutes from "./routes/chargerRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = process.env.CORS_ORIGIN?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins?.length ? allowedOrigins : true,
  }),
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", energyRoutes);
app.use("/api", chargerRoutes);
app.use("/api", reservationRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

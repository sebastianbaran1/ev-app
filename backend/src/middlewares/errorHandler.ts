import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../config/db.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message ?? "Invalid request data",
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2034") {
      res.status(409).json({
        error: "Request conflicted with another operation, please try again",
      });
      return;
    }
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};

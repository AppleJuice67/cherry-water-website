import { Router } from "express";
import { database } from "../database.js";

const router = Router();

// GET /api/health — confirms the API can reach its database.
router.get("/health", (_request, response) => {
  database.prepare("SELECT 1").get();
  response.json({ status: "ok", database: "connected" });
});

export default router;

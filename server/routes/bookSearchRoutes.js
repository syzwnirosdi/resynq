import { Router } from "express";
import pool from "../db.js";
import authenticateUser from "../middleware/authMiddleware.js";
import { createBookSearchService } from "../services/bookSearchService.js";

const router = Router();
const service = createBookSearchService({ pool });

// Authenticated and read-only. Does NOT touch users, backup_records or AINS.
router.get("/search", authenticateUser, async (req, res) => {
  try {
    const result = await service.search(req.query);
    res.setHeader("Cache-Control", "private, no-store");
    return res.json(result);
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
    console.error("[RESYNQ Book Search]", error);
    return res.status(503).json({ success: false, message: "Book lookup is temporarily unavailable. Manual entry is still supported." });
  }
});

export default router;

import { Router } from "express";
import authenticateUser from "../middleware/authMiddleware.js";
import { createBookResearchService } from "../services/bookResearchService.js";

const router = Router();
const service = createBookResearchService();
const rate = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 4; // One research action may incur multiple web-tool calls.

// POST /api/ai/book-research (mount this router under /api/ai)
router.post("/book-research", authenticateUser, async (req, res) => {
  const id = String(req.authUserId ?? "");
  if (!id) return res.status(401).json({ success: false, message: "Please sign in again." });
  const current = Date.now();
  const previous = rate.get(id);
  const entry = previous && previous.expiresAt > current ? previous : { count: 0, expiresAt: current + WINDOW_MS };
  if (entry.count >= MAX_REQUESTS) return res.status(429).json({ success: false, message: "Research limit reached. Try again later or use your notes." });
  entry.count += 1;
  rate.set(id, entry);
  if (rate.size > 1500) {
    for (const [key, value] of rate) if (value.expiresAt <= current) rate.delete(key);
  }
  try {
    const result = await service.research(req.body);
    res.setHeader("Cache-Control", "no-store");
    return res.json({ success: true, research: result });
  } catch (e) {
    console.error("RESYNQ Book Research:", e?.status || 500, e?.message);
    return res.status(e?.status || 500).json({ success: false,
      message: e?.status ? e.message : "Book research is unavailable. Try Use My Notes." });
  }
});
export default router;

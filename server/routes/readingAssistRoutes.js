import { Router } from "express";
import authenticateUser from "../middleware/authMiddleware.js";
import { createReadingAssistService } from "../services/readingAssistService.js";

const router = Router();
const service = createReadingAssistService();
const usage = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 8;

// POST /api/ai/reading-assist - authenticated, user-triggered, no database write.
router.post("/reading-assist", authenticateUser, async (req, res) => {
  const userId = String(req.authUserId ?? "");
  if (!userId) return res.status(401).json({ success: false, message: "Invalid session identity." });
  const now = Date.now();
  const previous = usage.get(userId);
  const active = previous && now < previous.until ? previous : { count: 0, until: now + WINDOW_MS };
  if (active.count >= MAX_REQUESTS) return res.status(429).json({ success: false, message: "You've reached the AI request limit. Please retry later." });
  active.count += 1;
  usage.set(userId, active);
  // Remove expired counters to keep memory bounded. Never store notes.
  if (usage.size > 2000) for (const [key, value] of usage) if (now >= value.until) usage.delete(key);
  try {
    const suggestions = await service.generate(req.body);
    return res.status(200).json({ success: true, suggestions });
  } catch (error) {
    return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to generate suggestions." });
  }
});
export default router;

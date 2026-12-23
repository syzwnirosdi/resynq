/**
 * OPTIONAL secure REST API for RESYNQ Settings.
 * Copy into server/routes/settingsRoutes.js only AFTER running migration.
 * Existing auth/records/schools routes are untouched.
 */
import express from "express";
import pool from "../db.js";
import authenticateUser from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authenticateUser);

function userIdFrom(req) {
  const id = req.authUserId ?? req.user?.userId ?? req.user?.user_id;
  return Number.isSafeInteger(Number(id)) && Number(id) > 0 ? Number(id) : null;
}

function rowToUser(row) {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phoneNumber: row.phone_number || "",
    school: { id: row.school_id, code: row.school_code || "", name: row.school_name || "" },
  };
}

const selectUser = `SELECT u.user_id, u.full_name, u.email, u.phone_number,
  u.school_id, s.school_code, s.school_name
  FROM public.users u LEFT JOIN public.schools s ON s.school_id = u.school_id
  WHERE u.user_id = $1 LIMIT 1`;

router.get("/profile", async (req, res) => {
  try {
    const userId = userIdFrom(req);
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized." });
    const result = await pool.query(selectUser, [userId]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: "User not found." });
    return res.json({ success: true, user: rowToUser(result.rows[0]) });
  } catch (error) {
    console.error("[RESYNQ Settings GET]", error);
    return res.status(500).json({ success: false, message: "Unable to retrieve account settings." });
  }
});

router.patch("/profile", async (req, res) => {
  try {
    const userId = userIdFrom(req);
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized." });
    const fullName = String(req.body?.fullName ?? "").trim().replace(/\s+/g, " ");
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    if (fullName.length < 2 || fullName.length > 120) return res.status(400).json({ success: false, message: "Full name must be 2–120 characters." });
    if (phoneNumber && !/^\+?[0-9\s()-]{7,20}$/.test(phoneNumber)) return res.status(400).json({ success: false, message: "Invalid phone number." });
    // Important: user_id is derived exclusively from verified JWT, never req.body.
    // Email, school_id, role, and password are deliberately not editable here.
    const updated = await pool.query(`UPDATE public.users
       SET full_name = $1, phone_number = NULLIF($2, ''), updated_at = NOW()
       WHERE user_id = $3 RETURNING user_id`, [fullName, phoneNumber, userId]);
    if (!updated.rows.length) return res.status(404).json({ success: false, message: "User not found." });
    const result = await pool.query(selectUser, [userId]);
    return res.json({ success: true, user: rowToUser(result.rows[0]) });
  } catch (error) {
    console.error("[RESYNQ Settings PATCH]", error);
    return res.status(500).json({ success: false, message: "Unable to save account settings." });
  }
});

export default router;

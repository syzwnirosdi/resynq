import express from "express";

import authenticateUser
  from "../middleware/authMiddleware.js";

import {
  createRecord,
  getRecords,
  syncCompletedRecord,
} from "../controllers/recordsController.js";


const router =
  express.Router();


/* =========================================================
   GET ALL RECORDS
   ========================================================= */

router.get(
  "/",
  authenticateUser,
  getRecords
);


/* =========================================================
   CREATE / UPDATE BACKUP RECORD
   ========================================================= */

router.post(
  "/",
  authenticateUser,
  createRecord
);


router.post(
  "/sync-completed",
  authenticateUser,
  syncCompletedRecord
);


export default router;
const express = require("express");

const authenticateUser =
  require("../middleware/authMiddleware");

const {
  selectSchool,
  completeOnboarding
} = require("../controllers/userController");

const router = express.Router();

router.put(
  "/school",
  authenticateUser,
  selectSchool
);

router.put(
  "/onboarding/complete",
  authenticateUser,
  completeOnboarding
);

module.exports = router;
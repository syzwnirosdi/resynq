const pool = require("../db");

const selectSchool = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { schoolId } = req.body;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School ID is required."
      });
    }

    const schoolResult = await pool.query(
      `
      SELECT
        school_id,
        school_code,
        school_name,
        district
      FROM schools
      WHERE school_id = $1
        AND active_status = TRUE
      `,
      [schoolId]
    );

    if (schoolResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Selected school was not found."
      });
    }

    await pool.query(
      `
      UPDATE users
      SET
        school_id = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
      `,
      [schoolId, userId]
    );

    return res.json({
      success: true,
      message: "School linked successfully.",
      school: schoolResult.rows[0],
      nextStep: "EXTENSION_SETUP"
    });

  } catch (error) {
    console.error("School selection error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to link the selected school."
    });
  }
};
const completeOnboarding = async (req, res) => {
  try {
    const userId = req.user.userId;

    const userResult = await pool.query(
      `
      SELECT school_id
      FROM users
      WHERE user_id = $1
      `,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    if (!userResult.rows[0].school_id) {
      return res.status(400).json({
        success: false,
        message: "Please select your school before completing onboarding."
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET
        onboarding_completed = TRUE,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1

      RETURNING
        user_id,
        school_id,
        onboarding_completed
      `,
      [userId]
    );

    return res.json({
      success: true,
      message: "Onboarding completed successfully.",
      user: result.rows[0],
      nextStep: "DASHBOARD"
    });

  } catch (error) {
    console.error("Onboarding error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete onboarding."
    });
  }
};
module.exports = {
  selectSchool,
  completeOnboarding
};
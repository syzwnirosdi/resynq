import pool from "../db.js";


export const getSchools = async (
  req,
  res
) => {
  try {
    const result =
      await pool.query(`
        SELECT
          school_id,
          school_code,
          school_name,
          district,
          active_status
        FROM schools
        WHERE active_status = TRUE
        ORDER BY school_name ASC
      `);


    const schools =
      result.rows.map(
        (school) => ({
          id:
            school.school_id,

          code:
            school.school_code,

          name:
            school.school_name,

          district:
            school.district,

          isActive:
            school.active_status,
        })
      );


    return res.status(200).json(
      schools
    );

  } catch (error) {
    console.error(
      "❌ RESYNQ GET /api/schools failed:",
      error
    );


    return res.status(500).json({
      success: false,

      message:
        "Unable to load RESYNQ schools.",

      error:
        error.message,
    });
  }
};
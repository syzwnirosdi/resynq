import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import pool from "../db.js";


/* =========================================================
   HELPERS
   ========================================================= */

const normalizeLanguage = (value) => {
  const language = String(
    value || "EN"
  ).toUpperCase();

  return language === "BM"
    ? "BM"
    : "EN";
};


const normalizeEmail = (value) => {
  return String(value || "")
    .trim()
    .toLowerCase();
};


const createToken = (user) => {
  const secret =
    process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "JWT_SECRET is not configured."
    );
  }

  return jwt.sign(
    {
      userId:
        user.user_id,

      email:
        user.email,
    },
    secret,
    {
      expiresIn:
        "7d",
    }
  );
};


/* =========================================================
   REGISTER

   IMPORTANT FLOW:

   Step 1:
   Register.jsx stores temporary information only.

   Step 2:
   User selects school.

   Step 3:
   This endpoint creates the final RESYNQ account.

   Frontend sends:
   {
     fullName,
     email,
     password,
     preferredLanguage,
     schoolCode
   }

   ========================================================= */

export const register = async (
  req,
  res
) => {
  const client =
    await pool.connect();

  try {
    const fullName =
      String(
        req.body.fullName ??
        req.body.full_name ??
        req.body.name ??
        ""
      ).trim();


    const email =
      normalizeEmail(
        req.body.email
      );


    const password =
      String(
        req.body.password ??
        ""
      );


    const preferredLanguage =
      normalizeLanguage(
        req.body.preferredLanguage ??
        req.body.preferred_language
      );


    const schoolCode =
      String(
        req.body.schoolCode ??
        req.body.school_code ??
        req.body.code ??
        ""
      ).trim();


    /* =====================================================
       VALIDATION
       ===================================================== */

    if (
      !fullName ||
      !email ||
      !password ||
      !schoolCode
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Full name, DELIMa email, password and school are required.",
      });
    }


    const delimaPattern =
      /^[a-zA-Z0-9._%+-]+@moe-dl\.edu\.my$/i;


    if (
      !delimaPattern.test(
        email
      )
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Please enter a valid DELIMa email.",
      });
    }


    if (
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Password must contain at least 8 characters.",
      });
    }


    await client.query(
      "BEGIN"
    );


    /* =====================================================
       CHECK DUPLICATE EMAIL

       USERS TABLE:
       user_id
       full_name
       email
       password_hash
       school_id
       preferred_language

       NO column named "id"
       ===================================================== */

    const existingUserResult =
      await client.query(
        `
          SELECT
            user_id,
            email
          FROM users
          WHERE LOWER(email) = LOWER($1)
          LIMIT 1
        `,
        [
          email,
        ]
      );


    if (
      existingUserResult.rows.length >
      0
    ) {
      await client.query(
        "ROLLBACK"
      );

      return res.status(409).json({
        success: false,

        message:
          "This DELIMa email already has a RESYNQ account.",
      });
    }


    /* =====================================================
       FIND SELECTED SCHOOL

       We search using school_code:
       Example: TEA0069

       Then retrieve school_id for users.school_id.
       ===================================================== */

    const schoolResult =
      await client.query(
        `
          SELECT
            school_id,
            school_code,
            school_name,
            district
          FROM schools
          WHERE LOWER(school_code) = LOWER($1)
          LIMIT 1
        `,
        [
          schoolCode,
        ]
      );


    if (
      schoolResult.rows.length ===
      0
    ) {
      await client.query(
        "ROLLBACK"
      );

      return res.status(404).json({
        success: false,

        message:
          "The selected school could not be found.",
      });
    }


    const selectedSchool =
      schoolResult.rows[0];


    const schoolId =
      selectedSchool.school_id;


    if (!schoolId) {
      throw new Error(
        "Selected school does not contain school_id."
      );
    }


    /* =====================================================
       HASH PASSWORD
       ===================================================== */

    const passwordHash =
      await bcrypt.hash(
        password,
        12
      );


    /* =====================================================
       CREATE USER

       IMPORTANT:
       RETURNING user_id
       NOT RETURNING id
       ===================================================== */

    const insertResult =
      await client.query(
        `
          INSERT INTO users
          (
            full_name,
            email,
            password_hash,
            school_id,
            preferred_language,
            role,
            created_at,
            updated_at
          )
          VALUES
          (
            $1,
            $2,
            $3,
            $4,
            $5,
            'student',
            NOW(),
            NOW()
          )
          RETURNING
            user_id,
            full_name,
            email,
            school_id,
            preferred_language,
            created_at,
            updated_at
        `,
        [
          fullName,
          email,
          passwordHash,
          schoolId,
          preferredLanguage,
        ]
      );


    const createdUser =
      insertResult.rows[0];


    await client.query(
      "COMMIT"
    );


    /* =====================================================
       CREATE AUTH TOKEN
       ===================================================== */

    const token =
      createToken(
        createdUser
      );


    console.log(
      "✅ RESYNQ account created:",
      {
        userId:
          createdUser.user_id,

        email:
          createdUser.email,

        schoolCode:
          selectedSchool.school_code,
      }
    );


    /* =====================================================
       RESPONSE
       ===================================================== */

    return res.status(201).json({
      success: true,

      message:
        "RESYNQ account created successfully.",

      token,

      user: {
        userId:
          createdUser.user_id,

        user_id:
          createdUser.user_id,

        fullName:
          createdUser.full_name,

        full_name:
          createdUser.full_name,

        email:
          createdUser.email,

        preferredLanguage:
          createdUser.preferred_language,

        preferred_language:
          createdUser.preferred_language,

        schoolId:
          createdUser.school_id,

        school_id:
          createdUser.school_id,

        onboardingCompleted:
          true,

        onboarding_completed:
          true,

        school: {
          id:
            selectedSchool.school_id,

          code:
            selectedSchool.school_code,

          name:
            selectedSchool.school_name,

          district:
            selectedSchool.district,
        },

        createdAt:
          createdUser.created_at,
      },
    });

  } catch (error) {
    try {
      await client.query(
        "ROLLBACK"
      );
    } catch {
      // Ignore rollback error.
    }


    console.error(
      "❌ RESYNQ registration error:",
      error
    );


    /* PostgreSQL duplicate key */
    if (
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,

        message:
          "This DELIMa email already has a RESYNQ account.",

        error:
          error.message,
      });
    }


    /* Foreign-key problem */
    if (
      error.code === "23503"
    ) {
      return res.status(400).json({
        success: false,

        message:
          "The selected school is not valid.",

        error:
          error.message,
      });
    }


    return res.status(500).json({
      success: false,

      message:
        "Unable to create your RESYNQ account.",

      /*
        Keep this during development.
        Later we can remove error details
        before deployment.
      */
      error:
        error.message,
    });

  } finally {
    client.release();
  }
};


/* =========================================================
   LOGIN
   ========================================================= */

export const login = async (req, res) => {
  try {
    // Legacy student clients send only email/password. Keep that working.
    const portal = String(req.body?.portal || "student").trim().toLowerCase();
    if (!['student', 'admin'].includes(portal)) {
      return res.status(400).json({ success: false, message: 'Invalid sign-in portal.' });
    }
    const email = normalizeEmail(req.body?.email);
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!password || (portal === 'student' ? !email : !username)) {
      return res.status(400).json({ success: false, message: portal === 'admin'
        ? 'Username and password are required.' : 'Email and password are required.' });
    }
    if (portal === 'student' && !/^[a-zA-Z0-9._%+-]+@moe-dl\.edu\.my$/i.test(email)) {
      return res.status(400).json({ success: false, message: 'A valid DELIMa email is required.' });
    }
    if (portal === 'admin' && !/^[a-z0-9_-]{4,40}$/.test(username)) {
      return res.status(400).json({ success: false, message: 'Invalid administrator username.' });
    }
    const condition = portal === 'admin'
      ? 'LOWER(u.username) = LOWER($1)' : 'LOWER(u.email) = LOWER($1)';
    const identifier = portal === 'admin' ? username : email;
    const result = await pool.query(`
      SELECT u.user_id, u.full_name, u.email, u.username,
        u.password_hash, u.school_id, u.preferred_language,
        u.role, u.is_verified, u.onboarding_completed, u.created_at,
        s.school_code, s.school_name, s.district
      FROM public.users u
      LEFT JOIN public.schools s ON s.school_id = u.school_id
      WHERE ${condition} LIMIT 1
    `, [identifier]);
    const user = result.rows[0];
    const valid = user && await bcrypt.compare(password, user.password_hash);
    // Do not leak whether a username exists or which portal it belongs to.
    if (!valid || String(user.role || '').toLowerCase() !== portal ||
        (portal === 'admin' && user.is_verified !== true)) {
      return res.status(401).json({ success: false, message: 'Invalid credentials or account access.' });
    }
    const token = createToken(user);
    return res.json({
      success: true, message: 'Login successful.', token,
      user: {
        userId: user.user_id, user_id: user.user_id,
        fullName: user.full_name, full_name: user.full_name,
        email: portal === 'student' ? user.email : null,
        username: portal === 'admin' ? user.username : null,
        role: portal,
        isVerified: user.is_verified === true,
        is_verified: user.is_verified === true,
        preferredLanguage: user.preferred_language,
        preferred_language: user.preferred_language,
        schoolId: user.school_id, school_id: user.school_id,
        onboardingCompleted: portal === 'admin' ? true :
          (user.onboarding_completed === true || Boolean(user.school_id)),
        onboarding_completed: portal === 'admin' ? true :
          (user.onboarding_completed === true || Boolean(user.school_id)),
        school: user.school_code ? {
          id: user.school_id, code: user.school_code,
          name: user.school_name, district: user.district,
        } : null,
      },
    });
  } catch (error) {
    console.error('RESYNQ login failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to log in to RESYNQ.' });
  }
};


/* =========================================================
   CURRENT USER
   ========================================================= */

export const getCurrentUser =
  async (
    req,
    res
  ) => {
    try {
      const userId =
        req.user?.userId ??
        req.user?.user_id;


      if (!userId) {
        return res.status(401).json({
          success: false,

          message:
            "Authentication required.",
        });
      }


      const result =
        await pool.query(
          `
            SELECT
              u.user_id,
              u.full_name,
              u.email,
              u.username,
              u.role,
              u.is_verified,
              u.school_id,
              u.preferred_language,
              u.created_at,

              s.school_code,
              s.school_name,
              s.district

            FROM users u

            LEFT JOIN schools s
              ON s.school_id =
                 u.school_id

            WHERE u.user_id = $1

            LIMIT 1
          `,
          [
            userId,
          ]
        );


      if (
        result.rows.length === 0
      ) {
        return res.status(404).json({
          success: false,

          message:
            "User not found.",
        });
      }


      const user =
        result.rows[0];


      return res.status(200).json({
        success: true,

        user: {
          userId:
            user.user_id,

          fullName:
            user.full_name,

          email: user.role === 'admin' ? null : user.email,
          username: user.role === 'admin' ? user.username : null,
          role: user.role,
          isVerified: user.is_verified === true,
          is_verified: user.is_verified === true,

          preferredLanguage:
            user.preferred_language,

          onboardingCompleted:
            Boolean(user.school_id),

          onboarding_completed:
            Boolean(user.school_id),

          school: user.school_code
            ? {
                id:
                  user.school_id,

                code:
                  user.school_code,

                name:
                  user.school_name,

                district:
                  user.district,
              }
            : null,
        },
      });

    } catch (error) {
      console.error(
        "❌ Current user error:",
        error
      );


      return res.status(500).json({
        success: false,

        message:
          "Unable to retrieve user.",

        error:
          error.message,
      });
    }
  };


/* =========================================================
   COMPATIBILITY EXPORTS

   These aliases help if your existing authRoutes.js
   previously imported registerUser / loginUser.
   ========================================================= */

export const registerUser =
  register;

export const loginUser =
  login;
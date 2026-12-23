import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import pool from "./db.js";

import authRoutes from "./routes/authRoutes.js";
import schoolRoutes from "./routes/schoolRoutes.js";
import recordsRoutes from "./routes/recordsRoutes.js";

// Existing book catalogue lookup (optional in the student UI).
import bookSearchRoutes from "./routes/bookSearchRoutes.js";

// Student AI: Use My Notes.
import readingAssistRoutes from "./routes/readingAssistRoutes.js";

// Student AI: Research Book (web-assisted source lookup).
import bookResearchRoutes from "./routes/bookResearchRoutes.js";

// Administrator role verification and protected PPD Besut dashboard.
// These are separate from the existing student authentication routes.
import createAuthRoleRouter from "./routes/authRoleRoutes.js";
import createAdminRouter from "./routes/adminRoutes.js";


/* =========================================================
   ENVIRONMENT
   ========================================================= */

dotenv.config();


/* =========================================================
   EXPRESS APP
   ========================================================= */

const app =
  express();


const PORT =
  process.env.PORT ||
  5000;


/* =========================================================
   CORS
   ========================================================= */

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",

  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175",
  "http://127.0.0.1:5176",
];


app.use(
  cors({
    origin: (
      origin,
      callback
    ) => {

      /* -----------------------------------------------
         Allow Postman / server-to-server requests
         ----------------------------------------------- */

      if (
        !origin
      ) {
        return callback(
          null,
          true
        );
      }


      /* -----------------------------------------------
         Allow RESYNQ frontend
         ----------------------------------------------- */

      if (
        allowedOrigins.includes(
          origin
        )
      ) {
        return callback(
          null,
          true
        );
      }


      console.warn(
        `[RESYNQ] CORS blocked origin: ${origin}`
      );


      return callback(
        new Error(
          `CORS blocked origin: ${origin}`
        )
      );
    },


    credentials:
      true,


    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],


    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);


/* =========================================================
   BODY PARSER
   ========================================================= */

app.use(
  express.json({
    limit:
      "2mb",
  })
);


app.use(
  express.urlencoded({
    extended:
      true,

    limit:
      "2mb",
  })
);


/* =========================================================
   REQUEST LOGGER
   ========================================================= */

app.use(
  (
    req,
    res,
    next
  ) => {

    const startedAt =
      Date.now();


    res.on(
      "finish",
      () => {

        const duration =
          Date.now() -
          startedAt;


        console.log(
          `[RESYNQ] ${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`
        );
      }
    );


    next();
  }
);


/* =========================================================
   ROOT
   ========================================================= */

app.get(
  "/",
  (
    req,
    res
  ) => {

    return res
      .status(200)
      .json({
        success:
          true,

        app:
          "RESYNQ",

        message:
          "RESYNQ backend is running.",

        version:
          "0.9.0",
      });
  }
);


/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get(
  "/api/health",
  async (
    req,
    res
  ) => {

    try {
      const result =
        await pool.query(`
          SELECT
            current_database()
              AS database_name,
            NOW()
              AS server_time
        `);


      return res
        .status(200)
        .json({
          success:
            true,

          server:
            "online",

          database:
            "connected",

          databaseName:
            result.rows[0]
              .database_name,

          serverTime:
            result.rows[0]
              .server_time,
        });

    } catch (
      error
    ) {
      console.error(
        "❌ RESYNQ health check failed:",
        error
      );


      return res
        .status(500)
        .json({
          success:
            false,

          server:
            "online",

          database:
            "disconnected",

          message:
            "Unable to connect to RESYNQ database.",

          error:
            error.message,
        });
    }
  }
);


/* =========================================================
   AUTH ROUTES

   POST /api/auth/register
   POST /api/auth/login
   ========================================================= */

app.use(
  "/api/auth",
  authRoutes
);


/* =========================================================
   ADMIN ROLE VERIFICATION
   GET /api/auth/role
   Retains POST /api/auth/login from existing authRoutes above.
   ========================================================= */

app.use(
  "/api/auth",
  createAuthRoleRouter({ pool })
);


/* =========================================================
   PROTECTED ADMIN PORTAL API
   GET /api/admin/me
   GET /api/admin/overview
   and other routes in adminRoutes.js
   ========================================================= */

app.use(
  "/api/admin",
  createAdminRouter({ pool })
);


/* =========================================================
   SCHOOL ROUTES

   GET /api/schools
   ========================================================= */

app.use(
  "/api/schools",
  schoolRoutes
);


/* =========================================================
   RECORD ROUTES

   GET  /api/records
   POST /api/records
   POST /api/records/sync-completed
   ========================================================= */

app.use(
  "/api/records",
  recordsRoutes
);


/* =========================================================
   BOOK METADATA ROUTES (existing dynamic catalogue search)
   ========================================================= */

app.use("/api/books", bookSearchRoutes);


/* =========================================================
   AI READING ASSISTANT ROUTES
   POST /api/ai/reading-assist  (student notes)
   POST /api/ai/book-research   (online book research)

   IMPORTANT: Both must be BEFORE 404 HANDLER.
   ========================================================= */

app.use("/api/ai", readingAssistRoutes);
app.use("/api/ai", bookResearchRoutes);


/* =========================================================
   404 HANDLER

   IMPORTANT:
   Must stay AFTER all real routes.
   ========================================================= */

app.use(
  (
    req,
    res
  ) => {

    return res
      .status(404)
      .json({
        success:
          false,

        message:
          "RESYNQ API route not found.",

        method:
          req.method,

        path:
          req.originalUrl,
      });
  }
);


/* =========================================================
   GLOBAL ERROR HANDLER
   ========================================================= */

app.use(
  (
    error,
    req,
    res,
    next
  ) => {

    console.error(
      "❌ RESYNQ server error:",
      error
    );


    if (
      res.headersSent
    ) {
      return next(
        error
      );
    }


    return res
      .status(
        error.status ||
        500
      )
      .json({
        success:
          false,

        message:
          error.message ||
          "Unexpected RESYNQ server error.",
      });
  }
);


/* =========================================================
   START SERVER
   ========================================================= */

const startServer =
  async () => {

    try {
      /* -----------------------------------------------
         Confirm PostgreSQL connection before listening
         ----------------------------------------------- */

      const databaseResult =
        await pool.query(`
          SELECT
            current_database()
              AS database_name
        `);


      const databaseName =
        databaseResult.rows[0]
          .database_name;


      app.listen(
        PORT,
        () => {

          console.log("");
          console.log(
            "=============================================="
          );

          console.log(
            "✨ RESYNQ BACKEND ONLINE"
          );

          console.log(
            "=============================================="
          );

          console.log(
            `🚀 Server: http://localhost:${PORT}`
          );

          console.log(
            `❤️ Health: http://localhost:${PORT}/api/health`
          );

          console.log(
            `🔐 Auth: http://localhost:${PORT}/api/auth`
          );

          console.log(
            `🏫 Schools: http://localhost:${PORT}/api/schools`
          );

          console.log(
            `📚 Records: http://localhost:${PORT}/api/records`
          );

          console.log(
            `✅ Completed Sync: http://localhost:${PORT}/api/records/sync-completed`
          );

          console.log(
            `🗄️ Database: ${databaseName}`
          );

          console.log(
            "=============================================="
          );

          console.log("");
        }
      );

    } catch (
      error
    ) {
      console.error("");
      console.error(
        "❌ RESYNQ backend could not start."
      );

      console.error(
        "❌ PostgreSQL connection failed:"
      );

      console.error(
        error.message
      );


      process.exit(
        1
      );
    }
  };


startServer();


/* =========================================================
   GRACEFUL SHUTDOWN
   ========================================================= */

const shutdown =
  async (
    signal
  ) => {

    console.log(
      `\n🛑 ${signal} received.`
    );


    try {
      await pool.end();


      console.log(
        "✅ PostgreSQL connection closed."
      );

    } catch (
      error
    ) {
      console.error(
        "❌ Error closing PostgreSQL:",
        error.message
      );
    }


    process.exit(
      0
    );
  };


process.on(
  "SIGINT",
  () =>
    shutdown(
      "SIGINT"
    )
);


process.on(
  "SIGTERM",
  () =>
    shutdown(
      "SIGTERM"
    )
);


export default app;

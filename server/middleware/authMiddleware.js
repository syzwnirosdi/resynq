import jwt from "jsonwebtoken";


/* =========================================================
   RESYNQ AUTHENTICATION MIDDLEWARE
   ========================================================= */

const authenticateUser =
  (
    req,
    res,
    next
  ) => {

    try {

      /* =====================================================
         AUTHORIZATION HEADER
         ===================================================== */

      const authHeader =
        req.headers.authorization;


      if (
        !authHeader ||
        !authHeader.startsWith(
          "Bearer "
        )
      ) {

        return res
          .status(401)
          .json({
            success: false,

            message:
              "Authentication required.",
          });
      }


      /* =====================================================
         TOKEN
         ===================================================== */

      const token =
        authHeader
          .slice(7)
          .trim();


      if (!token) {

        return res
          .status(401)
          .json({
            success: false,

            message:
              "Authentication token is missing.",
          });
      }


      /* =====================================================
         VERIFY JWT
         ===================================================== */

      const decoded =
        jwt.verify(
          token,
          process.env.JWT_SECRET
        );


      if (
        !decoded ||
        typeof decoded !==
          "object"
      ) {

        return res
          .status(401)
          .json({
            success: false,

            message:
              "Invalid authentication token.",
          });
      }


      /* =====================================================
         AUTHENTICATED USER

         Keep the complete JWT payload available.

         Different existing versions of RESYNQ may use:
         - userId
         - user_id
         - id
         - sub

         Normalize them here so future routes can use
         req.authUserId safely.
         ===================================================== */

      req.user =
        decoded;


      req.authUserId =
        decoded.userId ??
        decoded.user_id ??
        decoded.id ??
        decoded.sub ??
        null;


      req.authUserEmail =
        decoded.email ??
        null;


      next();

    } catch (error) {

      /* =====================================================
         EXPIRED TOKEN
         ===================================================== */

      if (
        error?.name ===
        "TokenExpiredError"
      ) {

        return res
          .status(401)
          .json({
            success: false,

            message:
              "Your RESYNQ session has expired. Please log in again.",
          });
      }


      /* =====================================================
         INVALID TOKEN
         ===================================================== */

      return res
        .status(401)
        .json({
          success: false,

          message:
            "Invalid or expired authentication token.",
        });
    }
  };


export default authenticateUser;
import pool
  from "../db.js";


const ALLOWED_STATUSES = [
  "DRAFT",
  "RECOVERED",
  "COMPLETED",
];


const cleanOptionalText =
  (
    value
  ) => {

    if (
      value ===
        undefined ||
      value ===
        null
    ) {
      return null;
    }


    const cleaned =
      String(
        value
      ).trim();


    if (
      !cleaned ||
      cleaned ===
        "https://"
    ) {
      return null;
    }


    return cleaned;
  };


const cleanRequiredText =
  (
    value
  ) => {

    return String(
      value ||
      ""
    ).trim();
  };


const cleanOptionalInteger =
  (
    value
  ) => {

    if (
      value ===
        undefined ||
      value ===
        null ||
      value ===
        ""
    ) {
      return null;
    }


    const parsed =
      Number.parseInt(
        value,
        10
      );


    if (
      Number.isNaN(
        parsed
      )
    ) {
      return NaN;
    }


    return parsed;
  };


const normalizeStatus =
  (
    value
  ) => {

    const cleaned =
      String(
        value ||
        "DRAFT"
      )
        .trim()
        .toUpperCase();


    return cleaned ||
      "DRAFT";
  };


const getCurrentUserAndSchool =
  async (
    userId,
    client = pool
  ) => {

    const result =
      await client.query(
        `
          SELECT
            user_id,
            school_id
          FROM users
          WHERE user_id = $1
          LIMIT 1
        `,
        [
          userId,
        ]
      );


    return (
      result.rows[0] ||
      null
    );
  };


const findExistingRecord =
  async ({
    userId,
    title,
    author,
    client = pool,
  }) => {

    const result =
      await client.query(
        `
          SELECT *
          FROM backup_records
          WHERE user_id = $1
            AND LOWER(TRIM(title)) =
                LOWER(TRIM($2))
            AND LOWER(TRIM(author)) =
                LOWER(TRIM($3))
          ORDER BY
            updated_at DESC NULLS LAST,
            created_at DESC NULLS LAST,
            backup_id DESC
          LIMIT 1
        `,
        [
          userId,
          title,
          author,
        ]
      );


    return (
      result.rows[0] ||
      null
    );
  };


const buildRecordPayload =
  (
    body,
    statusOverride = null
  ) => {

    const title =
      cleanRequiredText(
        body.title
      );


    const author =
      cleanRequiredText(
        body.author
      );


    const publicationYear =
      cleanOptionalInteger(
        body.publicationYear
      );


    const pageCount =
      cleanOptionalInteger(
        body.pageCount
      );


    const rating =
      cleanOptionalInteger(
        body.rating
      );


    const status =
      statusOverride ||
      normalizeStatus(
        body.status
      );


    return {
      title,
      author,

      category:
        cleanOptionalText(
          body.category
        ),

      materialType:
        cleanOptionalText(
          body.materialType
        ),

      language:
        cleanOptionalText(
          body.language
        ),

      publicationYear,

      isbn:
        cleanOptionalText(
          body.isbn
        ),

      pageCount,

      publisher:
        cleanOptionalText(
          body.publisher
        ),

      websiteUrl:
        cleanOptionalText(
          body.websiteUrl
        ),

      rating,

      summary:
        cleanOptionalText(
          body.summary
        ),

      lesson:
        cleanOptionalText(
          body.lesson
        ),

      status,
    };
  };


const validatePayload =
  (
    payload
  ) => {

    if (
      !payload.title
    ) {
      return "Title is required.";
    }


    if (
      !payload.author
    ) {
      return "Author is required.";
    }


    if (
      !ALLOWED_STATUSES.includes(
        payload.status
      )
    ) {
      return (
        `Invalid status. Allowed statuses: ${ALLOWED_STATUSES.join(
          ", "
        )}.`
      );
    }


    if (
      Number.isNaN(
        payload.publicationYear
      )
    ) {
      return "Publication year must be numeric.";
    }


    if (
      Number.isNaN(
        payload.pageCount
      )
    ) {
      return "Page count must be numeric.";
    }


    if (
      Number.isNaN(
        payload.rating
      )
    ) {
      return "Rating must be numeric.";
    }


    return null;
  };


/* =========================================================
   GET RECORDS
   ========================================================= */

export const getRecords =
  async (
    req,
    res
  ) => {

    try {
      const userId =
        req.authUserId;


      if (
        !userId
      ) {
        return res
          .status(401)
          .json({
            success:
              false,

            message:
              "Authentication required.",
          });
      }


      const result =
        await pool.query(
          `
            SELECT
              backup_id,
              user_id,
              school_id,
              category,
              material_type,
              language,
              title,
              publication_year,
              author,
              isbn,
              page_count,
              publisher,
              website_url,
              rating,
              summary,
              lesson,
              status,
              created_at,
              updated_at
            FROM backup_records
            WHERE user_id = $1
            ORDER BY
              updated_at DESC NULLS LAST,
              created_at DESC NULLS LAST,
              backup_id DESC
          `,
          [
            userId,
          ]
        );


      return res.json({
        success:
          true,

        count:
          result.rows.length,

        records:
          result.rows,
      });

    } catch (
      error
    ) {
      console.error(
        "GET records error:",
        error
      );


      return res
        .status(500)
        .json({
          success:
            false,

          message:
            "Unable to load records.",
        });
    }
  };


/* =========================================================
   CREATE / UPDATE BACKUP RECORD
   ========================================================= */

export const createRecord =
  async (
    req,
    res
  ) => {

    const client =
      await pool.connect();


    try {
      const userId =
        req.authUserId;


      if (
        !userId
      ) {
        return res
          .status(401)
          .json({
            success:
              false,

            message:
              "Authentication required.",
          });
      }


      const payload =
        buildRecordPayload(
          req.body
        );


      const validationError =
        validatePayload(
          payload
        );


      if (
        validationError
      ) {
        return res
          .status(400)
          .json({
            success:
              false,

            message:
              validationError,
          });
      }


      await client.query(
        "BEGIN"
      );


      const user =
        await getCurrentUserAndSchool(
          userId,
          client
        );


      if (
        !user
      ) {
        await client.query(
          "ROLLBACK"
        );


        return res
          .status(404)
          .json({
            success:
              false,

            message:
              "User account was not found.",
          });
      }


      if (
        !user.school_id
      ) {
        await client.query(
          "ROLLBACK"
        );


        return res
          .status(400)
          .json({
            success:
              false,

            message:
              "Please select your school before saving records.",
          });
      }


      const existing =
        await findExistingRecord({
          userId,
          title:
            payload.title,
          author:
            payload.author,
          client,
        });


      if (
        existing
      ) {
        // Never downgrade an already completed record
        // back to DRAFT.

        const nextStatus =
          existing.status ===
            "COMPLETED" &&
          payload.status !==
            "COMPLETED"

            ? "COMPLETED"
            : payload.status;


        const result =
          await client.query(
            `
              UPDATE backup_records
              SET
                school_id =
                  $1,

                category =
                  COALESCE($2, category),

                material_type =
                  COALESCE($3, material_type),

                language =
                  COALESCE($4, language),

                publication_year =
                  COALESCE($5, publication_year),

                isbn =
                  COALESCE($6, isbn),

                page_count =
                  COALESCE($7, page_count),

                publisher =
                  COALESCE($8, publisher),

                website_url =
                  COALESCE($9, website_url),

                rating =
                  COALESCE($10, rating),

                summary =
                  COALESCE($11, summary),

                lesson =
                  COALESCE($12, lesson),

                status =
                  $13,

                updated_at =
                  NOW()

              WHERE backup_id =
                $14

              RETURNING *
            `,
            [
              user.school_id,

              payload.category,

              payload.materialType,

              payload.language,

              payload.publicationYear,

              payload.isbn,

              payload.pageCount,

              payload.publisher,

              payload.websiteUrl,

              payload.rating,

              payload.summary,

              payload.lesson,

              nextStatus,

              existing.backup_id,
            ]
          );


        await client.query(
          "COMMIT"
        );


        return res.json({
          success:
            true,

          duplicate:
            true,

          action:
            "updated",

          record:
            result.rows[0],
        });
      }


      const result =
        await client.query(
          `
            INSERT INTO backup_records (
              user_id,
              school_id,
              category,
              material_type,
              language,
              title,
              publication_year,
              author,
              isbn,
              page_count,
              publisher,
              website_url,
              rating,
              summary,
              lesson,
              status,
              created_at,
              updated_at
            )
            VALUES (
              $1, $2, $3, $4,
              $5, $6, $7, $8,
              $9, $10, $11, $12,
              $13, $14, $15, $16,
              NOW(), NOW()
            )
            RETURNING *
          `,
          [
            userId,

            user.school_id,

            payload.category,

            payload.materialType,

            payload.language,

            payload.title,

            payload.publicationYear,

            payload.author,

            payload.isbn,

            payload.pageCount,

            payload.publisher,

            payload.websiteUrl,

            payload.rating,

            payload.summary,

            payload.lesson,

            payload.status,
          ]
        );


      await client.query(
        "COMMIT"
      );


      return res
        .status(201)
        .json({
          success:
            true,

          duplicate:
            false,

          action:
            "created",

          record:
            result.rows[0],
        });

    } catch (
      error
    ) {
      try {
        await client.query(
          "ROLLBACK"
        );
      } catch {
        // Ignore rollback failure.
      }


      console.error(
        "CREATE record error:",
        error
      );


      if (
        error.code ===
        "23514"
      ) {
        return res
          .status(400)
          .json({
            success:
              false,

            message:
              "The record contains an invalid constrained value.",
          });
      }


      if (
        error.code ===
        "23503"
      ) {
        return res
          .status(400)
          .json({
            success:
              false,

            message:
              "The user or school reference is invalid.",
          });
      }


      return res
        .status(500)
        .json({
          success:
            false,

          message:
            "Unable to save record.",
        });

    } finally {
      client.release();
    }
  };


/* =========================================================
   SYNC SUCCESSFUL AINS RECORD
   ========================================================= */

export const syncCompletedRecord =
  async (
    req,
    res
  ) => {

    const client =
      await pool.connect();


    try {
      const userId =
        req.authUserId;


      if (
        !userId
      ) {
        return res
          .status(401)
          .json({
            success:
              false,

            message:
              "Authentication required.",
          });
      }


      // Security:
      // We deliberately ignore body user_id / school_id.
      // Identity always comes from JWT.

      const payload =
        buildRecordPayload(
          req.body,
          "COMPLETED"
        );


      const validationError =
        validatePayload(
          payload
        );


      if (
        validationError
      ) {
        return res
          .status(400)
          .json({
            success:
              false,

            message:
              validationError,
          });
      }


      await client.query(
        "BEGIN"
      );


      const user =
        await getCurrentUserAndSchool(
          userId,
          client
        );


      if (
        !user
      ) {
        await client.query(
          "ROLLBACK"
        );


        return res
          .status(404)
          .json({
            success:
              false,

            message:
              "User account was not found.",
          });
      }


      if (
        !user.school_id
      ) {
        await client.query(
          "ROLLBACK"
        );


        return res
          .status(400)
          .json({
            success:
              false,

            message:
              "School selection is required before synchronizing records.",
          });
      }


      const existing =
        await findExistingRecord({
          userId,

          title:
            payload.title,

          author:
            payload.author,

          client,
        });


      // =================================================
      // EXISTING DRAFT / RECOVERED / COMPLETED
      //
      // Update the SAME row.
      // No duplicate.
      // =================================================

      if (
        existing
      ) {
        const result =
          await client.query(
            `
              UPDATE backup_records
              SET
                school_id =
                  $1,

                category =
                  COALESCE($2, category),

                material_type =
                  COALESCE($3, material_type),

                language =
                  COALESCE($4, language),

                publication_year =
                  COALESCE($5, publication_year),

                isbn =
                  COALESCE($6, isbn),

                page_count =
                  COALESCE($7, page_count),

                publisher =
                  COALESCE($8, publisher),

                website_url =
                  COALESCE($9, website_url),

                rating =
                  COALESCE($10, rating),

                summary =
                  COALESCE($11, summary),

                lesson =
                  COALESCE($12, lesson),

                status =
                  'COMPLETED',

                updated_at =
                  NOW()

              WHERE backup_id =
                $13

              RETURNING *
            `,
            [
              user.school_id,

              payload.category,

              payload.materialType,

              payload.language,

              payload.publicationYear,

              payload.isbn,

              payload.pageCount,

              payload.publisher,

              payload.websiteUrl,

              payload.rating,

              payload.summary,

              payload.lesson,

              existing.backup_id,
            ]
          );


        await client.query(
          "COMMIT"
        );


        console.log(
          "✅ AINS record updated to COMPLETED:",
          payload.title
        );


        return res.json({
          success:
            true,

          duplicate:
            true,

          action:
            "updated_to_completed",

          record:
            result.rows[0],
        });
      }


      // =================================================
      // NEW SUCCESSFUL AINS RECORD
      // =================================================

      const result =
        await client.query(
          `
            INSERT INTO backup_records (
              user_id,
              school_id,
              category,
              material_type,
              language,
              title,
              publication_year,
              author,
              isbn,
              page_count,
              publisher,
              website_url,
              rating,
              summary,
              lesson,
              status,
              created_at,
              updated_at
            )
            VALUES (
              $1, $2, $3, $4,
              $5, $6, $7, $8,
              $9, $10, $11, $12,
              $13, $14, $15,
              'COMPLETED',
              NOW(),
              NOW()
            )
            RETURNING *
          `,
          [
            userId,

            user.school_id,

            payload.category,

            payload.materialType,

            payload.language,

            payload.title,

            payload.publicationYear,

            payload.author,

            payload.isbn,

            payload.pageCount,

            payload.publisher,

            payload.websiteUrl,

            payload.rating,

            payload.summary,

            payload.lesson,
          ]
        );


      await client.query(
        "COMMIT"
      );


      console.log(
        "✅ New AINS completed record stored:",
        payload.title
      );


      return res
        .status(201)
        .json({
          success:
            true,

          duplicate:
            false,

          action:
            "created_completed",

          record:
            result.rows[0],
        });

    } catch (
      error
    ) {
      try {
        await client.query(
          "ROLLBACK"
        );
      } catch {
        // Ignore.
      }


      console.error(
        "AINS completed sync error:",
        error
      );


      return res
        .status(500)
        .json({
          success:
            false,

          message:
            "Unable to synchronize completed AINS record.",
        });

    } finally {
      client.release();
    }
  };
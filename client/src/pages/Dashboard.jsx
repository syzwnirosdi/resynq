import ResynqProfileMenu from "../components/ResynqProfileMenu.jsx";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import AppSidebar
  from "../components/AppSidebar.jsx";

import LanguageSwitcher
  from "../components/LanguageSwitcher.jsx";

import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import recordsIcon
  from "../assets/dashboard-icons/dashboard-records.png";

import backupIcon
  from "../assets/dashboard-icons/dashboard-backup.png";

import recoveryIcon
  from "../assets/dashboard-icons/dashboard-recovery.png";

import companionIcon
  from "../assets/dashboard-icons/dashboard-companion.png";

import searchIcon
  from "../assets/dashboard-icons/dashboard-search.png";

import protectionIcon
  from "../assets/dashboard-icons/dashboard-protection.png";

import "../styles/dashboard.css";
import "../styles/dashboard-home.css";


/* =========================================================
   API
   ========================================================= */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";


/* =========================================================
   BROWSER COMPANION
   ========================================================= */

const WEB_SOURCE =
  "RESYNQ_WEB_APP";

const COMPANION_SOURCE =
  "RESYNQ_COMPANION";

const PING =
  "RESYNQ_COMPANION_PING";

const PONG =
  "RESYNQ_COMPANION_PONG";

const SET_USER =
  "RESYNQ_SET_USER";

const USER_UPDATED =
  "RESYNQ_USER_UPDATED";

const GET_ACTIVE_DRAFT =
  "RESYNQ_GET_ACTIVE_DRAFT";

const ACTIVE_DRAFT =
  "RESYNQ_ACTIVE_DRAFT";


/* =========================================================
   ICONS
   ========================================================= */

function ResynqBellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none"
      stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}


function ArrowRight({
  size = 18,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


function ChevronDown() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}


/* =========================================================
   STORAGE HELPERS
   ========================================================= */

function safeParseJSON(
  value
) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}


function getFirstStoredValue(
  keys
) {
  for (
    const key
    of keys
  ) {
    const value =
      localStorage.getItem(
        key
      );

    if (
      value &&
      value.trim()
    ) {
      return value.trim();
    }
  }

  return "";
}


function getAuthToken() {
  return (
    sessionStorage.getItem(
      "resynqToken"
    ) ||

    localStorage.getItem(
      "resynqToken"
    ) ||

    localStorage.getItem(
      "token"
    ) ||

    sessionStorage.getItem(
      "token"
    ) ||

    ""
  );
}


/* =========================================================
   USER
   ========================================================= */

function getDashboardUser() {
  const storedUser =
    safeParseJSON(
      localStorage.getItem(
        "resynqUser"
      )
    ) || {};

  const registration =
    safeParseJSON(
      localStorage.getItem(
        "resynqRegistration"
      )
    ) || {};

  const email =
    getFirstStoredValue([
      "resynqUserEmail",
      "email",
    ]) ||

    storedUser.email ||

    registration.email ||

    "";

  const fullName =
    getFirstStoredValue([
      "resynqUserName",
      "resynqFullName",
      "fullName",
      "userName",
    ]) ||

    storedUser.full_name ||
    storedUser.fullName ||
    storedUser.name ||

    registration.fullName ||
    registration.full_name ||

    (
      email
        ? email.split("@")[0]
        : "Student"
    );

  const schoolFromUser =
    typeof storedUser.school ===
    "string"
      ? storedUser.school
      : (
          storedUser.school?.name ||
          storedUser.school?.school_name ||
          ""
        );

  const schoolName =
    getFirstStoredValue([
      "resynqSchoolName",
      "schoolName",
      "selectedSchoolName",
    ]) ||

    storedUser.school_name ||
    storedUser.schoolName ||
    schoolFromUser ||

    registration.schoolName ||

    "PPD Besut";

  return {
    email,
    fullName,
    schoolName,
  };
}


function getGreeting(
  language
) {
  const hour =
    new Date()
      .getHours();

  if (
    language === "BM"
  ) {
    if (
      hour < 12
    ) {
      return "Selamat Pagi";
    }

    if (
      hour < 18
    ) {
      return "Selamat Petang";
    }

    return "Selamat Malam";
  }

  if (
    hour < 12
  ) {
    return "Good Morning";
  }

  if (
    hour < 18
  ) {
    return "Good Afternoon";
  }

  return "Good Evening";
}


function getFirstName(
  fullName
) {
  return (
    String(
      fullName ||
      "Student"
    )
      .trim()
      .split(/\s+/)[0] ||
    "Student"
  );
}


function getInitials(
  fullName
) {
  const parts =
    String(
      fullName ||
      ""
    )
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  if (
    !parts.length
  ) {
    return "ST";
  }

  if (
    parts.length === 1
  ) {
    return parts[0]
      .slice(
        0,
        2
      )
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[
      parts.length - 1
    ][0]
  ).toUpperCase();
}


function getCurrentTime() {
  return new Intl.DateTimeFormat(
    undefined,
    {
      hour:
        "numeric",

      minute:
        "2-digit",
    }
  ).format(
    new Date()
  );
}


function formatRelativeDraftTime(
  value,
  language
) {
  if (!value) {
    return language === "BM"
      ? "Disimpan secara tempatan"
      : "Saved locally";
  }

  const date =
    new Date(
      value
    );

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return language === "BM"
      ? "Disimpan secara tempatan"
      : "Saved locally";
  }

  const difference =
    Date.now() -
    date.getTime();

  const minutes =
    Math.max(
      0,
      Math.floor(
        difference /
        60000
      )
    );

  if (
    minutes < 1
  ) {
    return language === "BM"
      ? "Baru sahaja disimpan"
      : "Saved just now";
  }

  if (
    minutes < 60
  ) {
    return language === "BM"
      ? `Disimpan ${minutes} minit lalu`
      : `Saved ${minutes}m ago`;
  }

  const hours =
    Math.floor(
      minutes /
      60
    );

  if (
    hours < 24
  ) {
    return language === "BM"
      ? `Disimpan ${hours} jam lalu`
      : `Saved ${hours}h ago`;
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      day:
        "numeric",

      month:
        "short",
    }
  ).format(
    date
  );
}


/* =========================================================
   DASHBOARD
   ========================================================= */

function Dashboard() {
  const navigate =
    useNavigate();

  const {
    language,
  } =
    useLanguage();

  const [
    user,
    setUser,
  ] =
    useState(
      () =>
        getDashboardUser()
    );

  const [
    searchQuery,
    setSearchQuery,
  ] =
    useState("");

  const [
    companionConnected,
    setCompanionConnected,
  ] =
    useState(false);

  const [
    companionChecking,
    setCompanionChecking,
  ] =
    useState(true);

  const [
    identitySynced,
    setIdentitySynced,
  ] =
    useState(false);

  const [
    companionVersion,
    setCompanionVersion,
  ] =
    useState("");

  const [
    records,
    setRecords,
  ] =
    useState([]);

  const [
    activeDraftState,
    setActiveDraftState,
  ] =
    useState({
      hasActiveDraft:
        false,

      count:
        0,

      draft:
        null,
    });

  const [
    activities,
    setActivities,
  ] =
    useState([]);


  /* =======================================================
     USER REFRESH
     ======================================================= */

  useEffect(
    () => {
      setUser(
        getDashboardUser()
      );
    },
    []
  );


  /* =======================================================
     ACTIVITY
     ======================================================= */

  const addActivity =
    useCallback(
      (
        title,
        description,
        icon
      ) => {

        setActivities(
          (
            previous
          ) => {

            const duplicate =
              previous.some(
                (
                  item
                ) =>
                  item.title ===
                    title &&
                  item.description ===
                    description
              );

            if (
              duplicate
            ) {
              return previous;
            }

            return [
              {
                id:
                  `${Date.now()}-${title}`,

                title,

                description,

                icon,

                time:
                  getCurrentTime(),
              },

              ...previous,
            ].slice(
              0,
              3
            );
          }
        );
      },
      []
    );


  /* =======================================================
     LOAD DATABASE RECORDS
     ======================================================= */

  const loadRecords =
    useCallback(
      async () => {

        const token =
          getAuthToken();

        if (
          !token
        ) {
          setRecords([]);
          return;
        }

        try {
          const response =
            await fetch(
              `${API_BASE_URL}/api/records`,
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          let data = {};

          try {
            data =
              await response.json();
          } catch {
            data = {};
          }

          if (
            !response.ok ||
            data.success ===
              false
          ) {
            throw new Error(
              data.message ||
              "Unable to load records."
            );
          }

          setRecords(
            Array.isArray(
              data.records
            )
              ? data.records
              : []
          );

        } catch (
          error
        ) {
          console.error(
            "Dashboard record load failed:",
            error
          );
        }
      },
      []
    );


  useEffect(
    () => {

      loadRecords();

      const timer =
        window.setInterval(
          loadRecords,
          10000
        );

      const handleFocus =
        () => {
          loadRecords();
        };

      const handleVisibility =
        () => {

          if (
            document.visibilityState ===
            "visible"
          ) {
            loadRecords();
          }
        };

      window.addEventListener(
        "focus",
        handleFocus
      );

      document.addEventListener(
        "visibilitychange",
        handleVisibility
      );

      return () => {

        window.clearInterval(
          timer
        );

        window.removeEventListener(
          "focus",
          handleFocus
        );

        document.removeEventListener(
          "visibilitychange",
          handleVisibility
        );
      };

    },
    [
      loadRecords,
    ]
  );


  /* =======================================================
     NEW COMPLETED RECORD SYNC EVENT
     ======================================================= */

  useEffect(
    () => {

      const handleRecordsUpdated =
        () => {

          console.log(
            "[RESYNQ Dashboard] Records updated. Refreshing..."
          );

          loadRecords();
        };

      window.addEventListener(
        "resynq:records-updated",
        handleRecordsUpdated
      );

      return () => {

        window.removeEventListener(
          "resynq:records-updated",
          handleRecordsUpdated
        );
      };

    },
    [
      loadRecords,
    ]
  );


  /* =======================================================
     ACTIVE DRAFT
     ======================================================= */

  const requestActiveDraft =
    useCallback(
      () => {

        window.postMessage(
          {
            source:
              WEB_SOURCE,

            type:
              GET_ACTIVE_DRAFT,
          },
          window.location.origin
        );
      },
      []
    );


  /* =======================================================
     COMPANION LISTENER
     ======================================================= */

  useEffect(
    () => {

      let detectionTimer;

      const handleMessage =
        (
          event
        ) => {

          if (
            event.source !==
              window ||
            !event.data
          ) {
            return;
          }

          const data =
            event.data;

          const {
            type,
          } =
            data;


          /* =============================================
             ACTIVE DRAFT
             ============================================= */

          if (
            type ===
            ACTIVE_DRAFT
          ) {
            const payload =
              data.payload ||
              data.data ||
              data;

            setActiveDraftState({
              hasActiveDraft:
                Boolean(
                  payload.hasActiveDraft
                ),

              count:
                Number(
                  payload.count ||
                  (
                    payload.hasActiveDraft
                      ? 1
                      : 0
                  )
                ),

              draft:
                payload.draft ||
                null,
            });

            return;
          }


          if (
            data.source !==
            COMPANION_SOURCE
          ) {
            return;
          }


          /* =============================================
             PONG
             ============================================= */

          if (
            type ===
            PONG
          ) {
            setCompanionConnected(
              true
            );

            setCompanionChecking(
              false
            );

            if (
              data.version
            ) {
              setCompanionVersion(
                data.version
              );
            }

            addActivity(
              language === "BM"
                ? "Browser Companion bersambung"
                : "Browser Companion connected",

              data.version
                ? `Version ${data.version}`
                : (
                    language === "BM"
                      ? "Perlindungan kesinambungan aktif."
                      : "Continuity protection is active."
                  ),

              companionIcon
            );

            if (
              user.email
            ) {
              window.postMessage(
                {
                  source:
                    WEB_SOURCE,

                  type:
                    SET_USER,

                  email:
                    user.email,
                },
                window.location.origin
              );
            }

            requestActiveDraft();
          }


          /* =============================================
             IDENTITY SYNC
             ============================================= */

          if (
            type ===
              USER_UPDATED &&
            data.success
          ) {
            setIdentitySynced(
              true
            );

            addActivity(
              language === "BM"
                ? "Identiti DELIMa diselaraskan"
                : "DELIMa identity synchronized",

              data.email ||
                user.email ||
                (
                  language === "BM"
                    ? "Identiti RESYNQ aktif."
                    : "RESYNQ identity is active."
                ),

              protectionIcon
            );
          }
        };


      window.addEventListener(
        "message",
        handleMessage
      );


      window.postMessage(
        {
          source:
            WEB_SOURCE,

          type:
            PING,
        },
        window.location.origin
      );


      requestActiveDraft();


      detectionTimer =
        window.setTimeout(
          () => {

            setCompanionChecking(
              false
            );

          },
          1800
        );


      return () => {

        window.removeEventListener(
          "message",
          handleMessage
        );

        window.clearTimeout(
          detectionTimer
        );
      };

    },
    [
      addActivity,
      language,
      requestActiveDraft,
      user.email,
    ]
  );


  /* =======================================================
     DRAFT POLLING
     ======================================================= */

  useEffect(
    () => {

      const timer =
        window.setInterval(
          requestActiveDraft,
          5000
        );

      const handleFocus =
        () => {
          requestActiveDraft();
        };

      const handleVisibility =
        () => {

          if (
            document.visibilityState ===
            "visible"
          ) {
            requestActiveDraft();
          }
        };

      window.addEventListener(
        "focus",
        handleFocus
      );

      document.addEventListener(
        "visibilitychange",
        handleVisibility
      );

      return () => {

        window.clearInterval(
          timer
        );

        window.removeEventListener(
          "focus",
          handleFocus
        );

        document.removeEventListener(
          "visibilitychange",
          handleVisibility
        );
      };

    },
    [
      requestActiveDraft,
    ]
  );


  /* =======================================================
     VALUES
     ======================================================= */

  const protectedRecords =
    records.length;


  const completedRecords =
    records.filter(
      (
        record
      ) =>
        String(
          record.status ||
          ""
        ).toUpperCase() ===
        "COMPLETED"
    ).length;


  const activeDrafts =
    activeDraftState
      .hasActiveDraft
      ? (
          activeDraftState.count ||
          1
        )
      : 0;


  const activeDraft =
    activeDraftState
      .hasActiveDraft
      ? activeDraftState.draft
      : null;


  const overallProtected =
    companionConnected &&
    identitySynced;


  const greeting =
    getGreeting(
      language
    );


  const firstName =
    useMemo(
      () =>
        getFirstName(
          user.fullName
        ),
      [
        user.fullName,
      ]
    );


  const initials =
    useMemo(
      () =>
        getInitials(
          user.fullName
        ),
      [
        user.fullName,
      ]
    );


  const protectionItems = [
    {
      label:
        "Browser Companion",

      value:
        companionChecking
          ? (
              language === "BM"
                ? "Memeriksa..."
                : "Checking..."
            )
          : companionConnected
          ? (
              language === "BM"
                ? "Bersambung"
                : "Connected"
            )
          : (
              language === "BM"
                ? "Tidak Bersambung"
                : "Not Connected"
            ),

      active:
        companionConnected,
    },

    {
      label:
        language === "BM"
          ? "Identiti RESYNQ"
          : "RESYNQ Identity",

      value:
        identitySynced
          ? (
              language === "BM"
                ? "Diselaraskan"
                : "Synced"
            )
          : user.email
          ? (
              language === "BM"
                ? "Menunggu"
                : "Waiting"
            )
          : (
              language === "BM"
                ? "Tidak Tersedia"
                : "Unavailable"
            ),

      active:
        identitySynced,
    },

    {
      label:
        language === "BM"
          ? "Auto-simpan"
          : "Auto-save",

      value:
        overallProtected
          ? (
              language === "BM"
                ? "Aktif"
                : "Active"
            )
          : (
              language === "BM"
                ? "Tidak Tersedia"
                : "Unavailable"
            ),

      active:
        overallProtected,
    },

    {
      label:
        language === "BM"
          ? "Pemulihan Tempatan"
          : "Local Recovery",

      value:
        companionConnected
          ? (
              language === "BM"
                ? "Sedia"
                : "Ready"
            )
          : (
              language === "BM"
                ? "Tidak Tersedia"
                : "Unavailable"
            ),

      active:
        companionConnected,
    },
  ];


  /* =======================================================
     OPEN AINS
     ======================================================= */

  const openAins =
    () => {

      window.open(
        "https://ains.moe.gov.my/web/new-record-book",
        "_blank",
        "noopener,noreferrer"
      );
    };


  /* =======================================================
     SEARCH
     ======================================================= */

  const handleSearchKeyDown =
    (
      event
    ) => {

      if (
        event.key ===
          "Enter" &&
        searchQuery.trim()
      ) {
        navigate(
          `/my-records?search=${encodeURIComponent(
            searchQuery.trim()
          )}`
        );
      }
    };


  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <main className="resynq-dashboard dashboard-page">

      <AppSidebar
        activePage="dashboard"
      />


      <section className="dashboard-main">

        {/* =================================================
            TOP BAR
            ================================================= */}

        <header className="dashboard-topbar">

          <div className="dashboard-search">

            <img
              src={searchIcon}
              alt=""
              className="dashboard-search-icon"
            />


            <input
              type="search"
              value={searchQuery}
              onChange={(
                event
              ) =>
                setSearchQuery(
                  event.target.value
                )
              }
              onKeyDown={
                handleSearchKeyDown
              }
              placeholder={
                language === "BM"
                  ? "Cari rekod, buku atau kata kunci..."
                  : "Search your records, books, or keywords..."
              }
            />


            <kbd>
              Ctrl K
            </kbd>

          </div>


          <div className="dashboard-topbar-actions">

            <LanguageSwitcher />


            <button
              type="button"
              className="dashboard-notification-button"
              aria-label="Notifications"
            >

              <ResynqBellIcon />


              <span className="dashboard-notification-dot" />

            </button>


            <span className="dashboard-topbar-divider" />


            <ResynqProfileMenu user={user} />

          </div>

        </header>


        {/* =================================================
            CONTENT
            ================================================= */}

        <div className="dashboard-content">

          {/* =================================================
              HERO
              ================================================= */}

          <section className="dashboard-hero">

            <div className="dashboard-hero-background" />

            <div className="dashboard-hero-overlay" />


            <div className="dashboard-hero-content">

              <h1>

                <span>
                  {greeting},
                </span>

                <strong>
                  {firstName}.
                </strong>

              </h1>


              <p>

                {
                  language === "BM"
                    ? "Kemajuan bacaan anda dilindungi dan sedia apabila anda kembali."
                    : "Your reading progress is protected and ready when you return."
                }

              </p>

            </div>


            <div className="dashboard-hero-quote">

              <span />

              <p>

                {
                  language === "BM"
                    ? (
                        <>
                          TERUSKAN
                          <br />
                          PERJALANAN ANDA
                        </>
                      )
                    : (
                        <>
                          CONTINUE
                          <br />
                          YOUR JOURNEY
                        </>
                      )
                }

              </p>

            </div>

          </section>


          {/* =================================================
              STATS
              ================================================= */}

          <section className="dashboard-stats">

            <article
              className="dashboard-stat-card dashboard-stat-gold"
              onClick={() =>
                navigate(
                  "/my-records"
                )
              }
            >

              <div className="dashboard-stat-icon">

                <img
                  src={recordsIcon}
                  alt=""
                />

              </div>


              <div className="dashboard-stat-copy">

                <strong>
                  {protectedRecords}
                </strong>

                <span>

                  {
                    language === "BM"
                      ? "Rekod Dilindungi"
                      : "Protected Records"
                  }

                </span>

                <small>

                  {
                    completedRecords > 0
                      ? (
                          language === "BM"
                            ? `${completedRecords} telah selesai`
                            : `${completedRecords} completed`
                        )
                      : (
                          language === "BM"
                            ? "Disimpan dalam RESYNQ"
                            : "Saved in RESYNQ"
                        )
                  }

                </small>

              </div>


              <span className="dashboard-stat-arrow">
                <ArrowRight />
              </span>

            </article>


            <article className="dashboard-stat-card dashboard-stat-blue">

              <div className="dashboard-stat-icon">

                <img
                  src={backupIcon}
                  alt=""
                />

              </div>


              <div className="dashboard-stat-copy">

                <strong>
                  {activeDrafts}
                </strong>

                <span>

                  {
                    language === "BM"
                      ? "Draf Aktif"
                      : "Active Drafts"
                  }

                </span>

                <small>

                  {
                    activeDrafts > 0
                      ? (
                          language === "BM"
                            ? "Sedang dilindungi secara tempatan"
                            : "Currently protected locally"
                        )
                      : (
                          language === "BM"
                            ? "Tiada entri belum selesai"
                            : "No unfinished entry"
                        )
                  }

                </small>

              </div>


              <span className="dashboard-stat-arrow">
                <ArrowRight />
              </span>

            </article>


            <article
              className={[
                "dashboard-stat-card",

                overallProtected
                  ? "dashboard-stat-green"
                  : "dashboard-stat-muted",
              ].join(" ")}
            >

              <div className="dashboard-stat-icon">

                <img
                  src={protectionIcon}
                  alt=""
                />

              </div>


              <div className="dashboard-stat-copy dashboard-stat-status">

                <strong>

                  {
                    overallProtected
                      ? (
                          language === "BM"
                            ? "Dilindungi"
                            : "Protected"
                        )
                      : (
                          language === "BM"
                            ? "Semak Tetapan"
                            : "Check Setup"
                        )
                  }

                </strong>


                <span>

                  {
                    overallProtected
                      ? (
                          language === "BM"
                            ? "Kesinambungan RESYNQ aktif"
                            : "RESYNQ continuity is ready"
                        )
                      : (
                          language === "BM"
                            ? "Browser Companion memerlukan perhatian"
                            : "Browser protection needs attention"
                        )
                  }

                </span>

              </div>


              <span className="dashboard-stat-arrow">
                <ArrowRight />
              </span>

            </article>

          </section>


          {/* =================================================
              CONTINUE CARD
              ================================================= */}

          <section className="dashboard-continue-card">

            <div className="dashboard-continue-background" />

            <div className="dashboard-continue-overlay" />


            <div className="dashboard-continue-content">

              <div className="dashboard-section-eyebrow">

                <span className="dashboard-eyebrow-ring" />

                {
                  language === "BM"
                    ? "SAMBUNG DARI TEMPAT ANDA BERHENTI"
                    : "CONTINUE WHERE YOU LEFT OFF"
                }

              </div>


              {
                activeDraft ? (

                  <>

                    <h2>

                      {
                        activeDraft.title ||
                        (
                          language === "BM"
                            ? "Rekod bacaan aktif"
                            : "Active reading record"
                        )
                      }

                    </h2>


                    <span className="dashboard-draft-badge">

                      {
                        activeDraft.author ||
                        "AINS Reading Record"
                      }

                    </span>


                    <p className="dashboard-save-state">

                      <span />

                      {
                        formatRelativeDraftTime(
                          activeDraft.lastUpdated,
                          language
                        )
                      }

                    </p>


                    <p className="dashboard-continue-description">

                      {
                        language === "BM"
                          ? `${activeDraft.filledFieldCount || 0} medan kini dilindungi oleh Browser Companion.`
                          : `${activeDraft.filledFieldCount || 0} fields are currently protected by Browser Companion.`
                      }

                    </p>

                  </>

                ) : (

                  <>

                    <h2>

                      {
                        language === "BM"
                          ? "Tiada draf aktif"
                          : "No active draft"
                      }

                    </h2>


                    <span className="dashboard-draft-badge">
                      RESYNQ Continuity
                    </span>


                    <p className="dashboard-save-state">

                      <span />

                      {
                        language === "BM"
                          ? "Ruang kerja anda kosong"
                          : "Your workspace is clear"
                      }

                    </p>


                    <p className="dashboard-continue-description">

                      {
                        language === "BM"
                          ? "Mulakan rekod bacaan di AINS dan RESYNQ akan melindungi medan yang disokong semasa anda mengisi."
                          : "Start a reading record in AINS and RESYNQ will protect supported fields while you work."
                      }

                    </p>

                  </>

                )
              }

            </div>


            <button
              type="button"
              className="dashboard-continue-button"
              onClick={openAins}
            >

              <span>

                {
                  activeDraft
                    ? (
                        language === "BM"
                          ? "Sambung"
                          : "Continue"
                      )
                    : "Open AINS"
                }

              </span>

              <ArrowRight size={19} />

            </button>

          </section>


          {/* =================================================
              LOWER GRID
              ================================================= */}

          <section className="dashboard-lower-grid">

            {/* PROTECTION */}

            <article className="dashboard-panel">

              <header className="dashboard-panel-header">

                <div className="dashboard-panel-heading">

                  <span className="dashboard-panel-icon">

                    <img
                      src={protectionIcon}
                      alt=""
                    />

                  </span>


                  <div>

                    <h2>

                      {
                        language === "BM"
                          ? "Status Perlindungan"
                          : "Protection Status"
                      }

                    </h2>


                    <p>

                      {
                        overallProtected
                          ? (
                              language === "BM"
                                ? "Semua perlindungan utama berfungsi."
                                : "Everything is working normally."
                            )
                          : (
                              language === "BM"
                                ? "Lengkapkan semakan perlindungan yang diperlukan."
                                : "Complete the required protection checks."
                            )
                      }

                    </p>

                  </div>

                </div>


                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      "/extension-setup"
                    )
                  }
                >

                  {
                    language === "BM"
                      ? "Lihat butiran"
                      : "View details"
                  }

                  <ArrowRight size={15} />

                </button>

              </header>


              <div className="dashboard-protection-list">

                {
                  protectionItems.map(
                    (
                      item
                    ) => (

                      <div
                        className="dashboard-protection-row"
                        key={item.label}
                      >

                        <span
                          className={[
                            "dashboard-status-dot",

                            item.active
                              ? "is-ok"
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        />


                        <span className="dashboard-protection-label">
                          {item.label}
                        </span>


                        <strong
                          className={
                            item.active
                              ? "is-ok"
                              : ""
                          }
                        >
                          {item.value}
                        </strong>

                      </div>

                    )
                  )
                }

              </div>


              {
                companionVersion && (

                  <div className="dashboard-companion-version">

                    Browser Companion v
                    {companionVersion}

                  </div>

                )
              }

            </article>


            {/* ACTIVITY */}

            <article className="dashboard-panel">

              <header className="dashboard-panel-header">

                <div className="dashboard-panel-heading">

                  <span className="dashboard-panel-icon">

                    <img
                      src={recoveryIcon}
                      alt=""
                    />

                  </span>


                  <div>

                    <h2>

                      {
                        language === "BM"
                          ? "Aktiviti Terkini"
                          : "Recent Activity"
                      }

                    </h2>


                    <p>

                      {
                        language === "BM"
                          ? "Aktiviti semasa sesi RESYNQ."
                          : "Current RESYNQ session activity."
                      }

                    </p>

                  </div>

                </div>

              </header>


              <div className="dashboard-activity-list">

                {
                  activities.length >
                  0 ? (

                    activities.map(
                      (
                        activity
                      ) => (

                        <div
                          className="dashboard-activity-row"
                          key={activity.id}
                        >

                          <div className="dashboard-activity-timeline">

                            <span className="dashboard-activity-line" />

                            <span className="dashboard-activity-icon">

                              <img
                                src={activity.icon}
                                alt=""
                              />

                            </span>

                          </div>


                          <div className="dashboard-activity-copy">

                            <strong>
                              {activity.title}
                            </strong>

                            <span>
                              {activity.description}
                            </span>

                          </div>


                          <time>
                            {activity.time}
                          </time>

                        </div>

                      )
                    )

                  ) : (

                    <div className="dashboard-empty-activity">

                      <span className="dashboard-empty-icon">

                        <img
                          src={recoveryIcon}
                          alt=""
                        />

                      </span>


                      <div>

                        <strong>

                          {
                            language === "BM"
                              ? "Belum ada aktiviti terkini"
                              : "No recent activity yet"
                          }

                        </strong>


                        <p>

                          {
                            language === "BM"
                              ? "Aktiviti RESYNQ akan muncul di sini semasa ciri kesinambungan digunakan."
                              : "RESYNQ activity will appear here while continuity features are used."
                          }

                        </p>

                      </div>

                    </div>

                  )
                }

              </div>

            </article>

          </section>


          <p className="dashboard-prototype-note">
            RESYNQ Prototype · Offline-first continuity for supported AINS reading records.
          </p>

        </div>

      </section>

    </main>
  );
}


export default Dashboard;
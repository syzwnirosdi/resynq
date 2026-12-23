import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import LanguageToggle
  from "../components/LanguageToggle.jsx";

import {
  useLanguage,
} from "../context/LanguageContext.jsx";


/* =========================================================
   ASSETS
   ========================================================= */

import setupBackground
  from "../assets/login-bg-premium.png";

import installBackground
  from "../assets/companion-install-bg.png";

import resynqMark
  from "../assets/resynq-mark.png";

import browserCompanionIcon
  from "../assets/icons/browser-companion-gold.png";

import chromeLogo
  from "../assets/browsers/chrome.png";

import edgeLogo
  from "../assets/browsers/edge.png";


/* =========================================================
   STYLE
   ========================================================= */

import "../styles/extension-setup.css";


/* =========================================================
   CONSTANTS
   ========================================================= */

const WEB_SOURCE =
  "RESYNQ_WEB_APP";

const COMPANION_SOURCE =
  "RESYNQ_COMPANION";

const MESSAGE_TYPES = {
  PING:
    "RESYNQ_COMPANION_PING",

  PONG:
    "RESYNQ_COMPANION_PONG",

  SET_USER:
    "RESYNQ_SET_USER",

  USER_UPDATED:
    "RESYNQ_USER_UPDATED",
};


/* =========================================================
   ICONS
   ========================================================= */

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12 4 4L19 6" />
  </svg>
);


const ArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m14 7 5 5-5 5" />
  </svg>
);


const CloudSaveIcon = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 46h27a11 11 0 0 0 1-22 16 16 0 0 0-30-4A13 13 0 0 0 19 46Z" />
    <path d="M32 26v14" />
    <path d="m26 34 6 6 6-6" />
  </svg>
);


const RestoreIcon = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 10h25l8 8v34H18Z" />
    <path d="M43 10v10h10" />

    <circle
      cx="29"
      cy="39"
      r="9"
    />

    <path d="M29 34v6l4 3" />
  </svg>
);


const ShieldIcon = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M32 7 51 15v15c0 13-8 21-19 27C21 51 13 43 13 30V15Z" />
    <path d="m23 31 6 6 12-13" />
  </svg>
);


const InfoIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="9"
    />

    <path d="M12 11v6" />

    <path d="M12 7h.01" />
  </svg>
);


/* =========================================================
   STEPPER
   ========================================================= */

function CompanionStepper({
  step,
  copy,
}) {
  const steps = [
    copy.overview,
    copy.install,
    copy.connect,
  ];


  return (
    <div className="companion-stepper">

      {steps.map(
        (
          label,
          index
        ) => {
          const number =
            index + 1;

          const complete =
            number < step;

          const active =
            number === step;


          return (
            <div
              className="companion-step-fragment"
              key={label}
            >

              <div
                className={[
                  "companion-step",
                  complete
                    ? "is-complete"
                    : "",
                  active
                    ? "is-active"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >

                <div className="companion-step-circle">
                  {
                    complete
                      ? "✓"
                      : number
                  }
                </div>


                <span>
                  {label}
                </span>

              </div>


              {number < 3 && (
                <div
                  className={[
                    "companion-step-line",
                    complete
                      ? "is-complete"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              )}

            </div>
          );
        }
      )}

    </div>
  );
}


/* =========================================================
   MAIN PAGE
   ========================================================= */

function ExtensionSetup() {
  const navigate =
    useNavigate();


  const {
    language,
  } = useLanguage();


  const [
    step,
    setStep,
  ] = useState(1);


  const [
    copied,
    setCopied,
  ] = useState(false);


  const [
    detecting,
    setDetecting,
  ] = useState(false);


  const [
    detectionError,
    setDetectionError,
  ] = useState("");


  const [
    identitySynced,
    setIdentitySynced,
  ] = useState(false);


  const [
    syncedEmail,
    setSyncedEmail,
  ] = useState("");


  const [
    companionData,
    setCompanionData,
  ] = useState({
    browser: "",
    version: "",
    autoSave: false,
  });


  /* =======================================================
     TRANSLATIONS
     ======================================================= */

  const translations = {
    EN: {
      overview:
        "Overview",

      install:
        "Install",

      connect:
        "Connect",


      /* STEP 1 */

      overviewHeroBefore:
        "Set up your",

      overviewHeroAccent:
        "browser companion.",

      overviewHeroDescription:
        "The RESYNQ Browser Companion helps protect in-progress entries, restore interrupted work, and keep supported AINS and NILAM form progress within reach.",

      benefitsTitle:
        "What you’ll get",

      autoTitle:
        "Auto-save while you work",

      autoText:
        "Your in-progress form data can be saved locally while you work on supported pages.",

      restoreTitle:
        "Restore interrupted entries",

      restoreText:
        "Continue from saved progress if your browser or session is interrupted.",

      confidenceTitle:
        "Stay in control",

      confidenceText:
        "RESYNQ restores information for your review. Final submission remains under your control.",

      setupTitleBefore:
        "Browser Companion",

      setupTitleAccent:
        "Setup",

      setupDescription:
        "Prepare the RESYNQ Browser Companion to support continuity while you work with compatible educational forms.",

      whatItDoes:
        "What the companion does",

      lightweight:
        "A lightweight browser companion designed to support RESYNQ continuity.",

      bullet1:
        "Auto-save supported in-progress form entries locally",

      bullet2:
        "Restore interrupted forms and unfinished entries",

      bullet3:
        "Support RESYNQ recovery workflows",

      bullet4:
        "Keep final review and submission under your control",

      bullet5:
        "Operate only on supported RESYNQ workflows",

      supported:
        "Target browsers",

      browserNote:
        "Designed for modern Chromium-based browsers.",

      chrome:
        "Google Chrome",

      edge:
        "Microsoft Edge",

      chromium:
        "Chromium-based",

      start:
        "Start Setup",

      later:
        "Maybe later",


      /* STEP 2 */

      installHeroBefore:
        "Installation",

      installHeroAccent:
        "guide",

      installHeroDescription:
        "Prepare the extension once, then return here to verify that RESYNQ can communicate with your browser.",

      threeSteps:
        "3 simple steps",

      installStep1:
        "Open Extensions",

      installStep1Text:
        "Open your browser extension management page and turn on Developer Mode.",

      installStep2:
        "Load RESYNQ",

      installStep2Text:
        "Choose Load unpacked, then select your RESYNQ extension folder.",

      installStep3:
        "Pin and return",

      installStep3Text:
        "Pin RESYNQ to your toolbar and return here to check the connection.",

      installPanelBefore:
        "Prepare RESYNQ",

      installPanelAccent:
        "Companion",

      installPanelDescription:
        "Complete the local setup, then verify that this browser can communicate with RESYNQ.",

      prototypeLabel:
        "LOCAL DEVELOPMENT",

      prototypeTitle:
        "Load unpacked extension",

      prototypeText:
        "This development build is not yet distributed through a public browser store.",

      copyAddress:
        "Copy Browser Address",

      copied:
        "Browser address copied",

      installed:
        "I’ve loaded RESYNQ",

      backOverview:
        "Back to overview",

      noDetection:
        "Waiting for Browser Companion",

      noDetectionText:
        "Make sure RESYNQ is loaded and enabled in your browser, then try again.",

      checking:
        "Checking for RESYNQ Browser Companion...",


      /* STEP 3 */

      readyBefore:
        "You’re",

      readyAccent:
        "ready.",

      readyDescription:
        "Your Browser Companion is connected. RESYNQ can now support local auto-save and recovery on compatible form workflows.",

      nextTitle:
        "What’s next",

      installedTitle:
        "Companion connected",

      installedText:
        "RESYNQ can communicate with the Browser Companion in this browser.",

      protectedTitle:
        "Continuity ready",

      protectedText:
        "Supported in-progress entries can now use RESYNQ save and recovery workflows.",

      connectedBefore:
        "Browser Companion",

      connectedAccent:
        "Connected",

      connectedDescription:
        "RESYNQ successfully detected the Browser Companion in your browser.",

      connectedCard:
        "Browser Companion Connected",

      connectedCardText:
        "Your companion is active and ready.",

      browser:
        "Browser",

      version:
        "Version",

      status:
        "Companion Status",

      connected:
        "Connected",

      autoSave:
        "Auto-save",

      enabled:
        "Enabled",

      ready:
        "Ready",

      identity:
        "RESYNQ Identity",

      synced:
        "Synced",

      next:
        "NEXT",

      nextPanelTitle:
        "Continue to RESYNQ",

      nextPanelText:
        "Head to your dashboard to manage records, recovery activity and Browser Companion status.",

      dashboard:
        "Go to Dashboard",
    },


    BM: {
      overview:
        "Pengenalan",

      install:
        "Pasang",

      connect:
        "Sambung",


      /* STEP 1 */

      overviewHeroBefore:
        "Sediakan",

      overviewHeroAccent:
        "browser companion anda.",

      overviewHeroDescription:
        "RESYNQ Browser Companion membantu melindungi kemasukan yang sedang diisi, memulihkan kerja yang terganggu dan memastikan kemajuan borang AINS serta NILAM yang disokong kekal dalam jangkauan.",

      benefitsTitle:
        "Apa yang anda dapat",

      autoTitle:
        "Auto-simpan semasa bekerja",

      autoText:
        "Data borang yang sedang diisi boleh disimpan secara setempat ketika anda bekerja pada halaman yang disokong.",

      restoreTitle:
        "Pulihkan kemasukan terganggu",

      restoreText:
        "Sambung semula daripada kemajuan yang disimpan jika pelayar atau sesi anda terganggu.",

      confidenceTitle:
        "Kekal dalam kawalan",

      confidenceText:
        "RESYNQ memulihkan maklumat untuk semakan anda. Penghantaran akhir kekal di bawah kawalan anda.",

      setupTitleBefore:
        "Tetapan Browser",

      setupTitleAccent:
        "Companion",

      setupDescription:
        "Sediakan RESYNQ Browser Companion untuk menyokong kesinambungan semasa menggunakan borang pendidikan yang serasi.",

      whatItDoes:
        "Fungsi browser companion",

      lightweight:
        "Browser companion ringan yang direka untuk menyokong kesinambungan RESYNQ.",

      bullet1:
        "Auto-simpan kemasukan borang yang disokong secara setempat",

      bullet2:
        "Pulihkan borang yang terganggu dan kemasukan yang belum selesai",

      bullet3:
        "Sokong aliran kerja pemulihan RESYNQ",

      bullet4:
        "Kekalkan semakan dan penghantaran akhir di bawah kawalan anda",

      bullet5:
        "Berfungsi hanya pada aliran kerja RESYNQ yang disokong",

      supported:
        "Pelayar sasaran",

      browserNote:
        "Direka untuk pelayar moden berasaskan Chromium.",

      chrome:
        "Google Chrome",

      edge:
        "Microsoft Edge",

      chromium:
        "Berasaskan Chromium",

      start:
        "Mulakan Tetapan",

      later:
        "Nanti dahulu",


      /* STEP 2 */

      installHeroBefore:
        "Panduan",

      installHeroAccent:
        "pemasangan",

      installHeroDescription:
        "Sediakan extension sekali sahaja, kemudian kembali ke sini untuk mengesahkan sambungan RESYNQ dengan pelayar anda.",

      threeSteps:
        "3 langkah mudah",

      installStep1:
        "Buka Extensions",

      installStep1Text:
        "Buka halaman pengurusan extension pelayar dan aktifkan Developer Mode.",

      installStep2:
        "Muatkan RESYNQ",

      installStep2Text:
        "Pilih Load unpacked, kemudian pilih folder extension RESYNQ anda.",

      installStep3:
        "Pin dan kembali",

      installStep3Text:
        "Pin RESYNQ pada toolbar dan kembali ke halaman ini untuk memeriksa sambungan.",

      installPanelBefore:
        "Sediakan RESYNQ",

      installPanelAccent:
        "Companion",

      installPanelDescription:
        "Lengkapkan tetapan setempat, kemudian sahkan bahawa pelayar ini boleh berkomunikasi dengan RESYNQ.",

      prototypeLabel:
        "PEMBANGUNAN SETEMPAT",

      prototypeTitle:
        "Muatkan extension unpacked",

      prototypeText:
        "Build pembangunan ini belum diedarkan melalui browser store awam.",

      copyAddress:
        "Salin Alamat Pelayar",

      copied:
        "Alamat pelayar disalin",

      installed:
        "Saya sudah muatkan RESYNQ",

      backOverview:
        "Kembali ke pengenalan",

      noDetection:
        "Menunggu Browser Companion",

      noDetectionText:
        "Pastikan RESYNQ telah dimuatkan dan diaktifkan dalam pelayar, kemudian cuba lagi.",

      checking:
        "Sedang mencari RESYNQ Browser Companion...",


      /* STEP 3 */

      readyBefore:
        "Anda",

      readyAccent:
        "sudah bersedia.",

      readyDescription:
        "Browser Companion anda telah disambungkan. RESYNQ kini boleh menyokong auto-simpan setempat dan pemulihan bagi aliran borang yang serasi.",

      nextTitle:
        "Apa seterusnya",

      installedTitle:
        "Companion disambungkan",

      installedText:
        "RESYNQ kini boleh berkomunikasi dengan Browser Companion dalam pelayar ini.",

      protectedTitle:
        "Kesinambungan tersedia",

      protectedText:
        "Kemasukan yang disokong kini boleh menggunakan aliran simpan dan pemulihan RESYNQ.",

      connectedBefore:
        "Browser Companion",

      connectedAccent:
        "Disambungkan",

      connectedDescription:
        "RESYNQ berjaya mengesan Browser Companion dalam pelayar anda.",

      connectedCard:
        "Browser Companion Disambungkan",

      connectedCardText:
        "Browser Companion anda aktif dan bersedia.",

      browser:
        "Pelayar",

      version:
        "Versi",

      status:
        "Status Companion",

      connected:
        "Disambungkan",

      autoSave:
        "Auto-simpan",

      enabled:
        "Diaktifkan",

      ready:
        "Bersedia",

      identity:
        "Identiti RESYNQ",

      synced:
        "Diselaraskan",

      next:
        "SETERUSNYA",

      nextPanelTitle:
        "Teruskan ke RESYNQ",

      nextPanelText:
        "Pergi ke dashboard untuk mengurus rekod, aktiviti pemulihan dan status Browser Companion.",

      dashboard:
        "Pergi ke Dashboard",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];


  /* =======================================================
     BROWSER DETECTION
     ======================================================= */

  const browserName =
    useMemo(
      () => {
        const userAgent =
          navigator.userAgent;


        if (
          userAgent.includes(
            "Edg/"
          )
        ) {
          return "Microsoft Edge";
        }


        if (
          userAgent.includes(
            "Chrome/"
          )
        ) {
          return "Google Chrome";
        }


        return "Chromium Browser";
      },
      []
    );


  /* =======================================================
     NORMALIZE EMAIL
     ======================================================= */

  const normalizeEmail =
    useCallback(
      (
        value = ""
      ) => {
        return String(value)
          .trim()
          .toLowerCase();
      },
      []
    );


  /* =======================================================
     GET CURRENT RESYNQ EMAIL
     ======================================================= */

  const getCurrentResynqEmail =
    useCallback(
      () => {
        const storedEmail =
          localStorage.getItem(
            "resynqUserEmail"
          );


        return normalizeEmail(
          storedEmail || ""
        );
      },
      [
        normalizeEmail,
      ]
    );


  /* =======================================================
     AUTO SYNC IDENTITY
     ======================================================= */

  const syncResynqIdentityToCompanion =
    useCallback(
      () => {
        const email =
          getCurrentResynqEmail();


        if (!email) {
          console.warn(
            "[RESYNQ] No DELIMa email found for Browser Companion identity sync."
          );


          setIdentitySynced(false);

          setSyncedEmail("");

          return false;
        }


        console.log(
          "[RESYNQ] Sending DELIMa identity to Browser Companion:",
          email
        );


        window.postMessage(
          {
            source:
              WEB_SOURCE,

            type:
              MESSAGE_TYPES.SET_USER,

            email,
          },
          window.location.origin
        );


        return true;
      },
      [
        getCurrentResynqEmail,
      ]
    );


  /* =======================================================
     LISTEN FOR IDENTITY SYNC RESPONSE
     ======================================================= */

  useEffect(
    () => {
      const handleCompanionMessage =
        (
          event
        ) => {
          if (
            event.source !==
            window
          ) {
            return;
          }


          if (
            event.origin !==
            window.location.origin
          ) {
            return;
          }


          const data =
            event.data;


          if (
            !data ||
            typeof data !==
            "object"
          ) {
            return;
          }


          if (
            data.source !==
            COMPANION_SOURCE
          ) {
            return;
          }


          if (
            data.type !==
            MESSAGE_TYPES.USER_UPDATED
          ) {
            return;
          }


          if (
            data.success ===
            true
          ) {
            const email =
              normalizeEmail(
                data.email || ""
              );


            setIdentitySynced(
              true
            );

            setSyncedEmail(
              email
            );


            console.log(
              "[RESYNQ] ✅ DELIMa identity synchronized with Browser Companion:",
              email
            );


            return;
          }


          setIdentitySynced(
            false
          );


          console.warn(
            "[RESYNQ] Browser Companion identity synchronization failed."
          );
        };


      window.addEventListener(
        "message",
        handleCompanionMessage
      );


      return () => {
        window.removeEventListener(
          "message",
          handleCompanionMessage
        );
      };
    },
    [
      normalizeEmail,
    ]
  );


  /* =======================================================
     COPY EXTENSIONS ADDRESS
     ======================================================= */

  const copyExtensionsAddress =
    async () => {
      const address =
        browserName ===
        "Microsoft Edge"
          ? "edge://extensions/"
          : "chrome://extensions/";


      try {
        await navigator.clipboard.writeText(
          address
        );


        setCopied(
          true
        );


        window.setTimeout(
          () => {
            setCopied(
              false
            );
          },
          1800
        );
      } catch (
        error
      ) {
        console.error(
          "[RESYNQ] Unable to copy extensions address:",
          error
        );


        setCopied(
          false
        );
      }
    };


  /* =======================================================
     DETECT BROWSER COMPANION
     ======================================================= */

  const detectCompanion =
    useCallback(
      () => {
        if (
          detecting
        ) {
          return;
        }


        setDetectionError(
          ""
        );

        setDetecting(
          true
        );

        setIdentitySynced(
          false
        );


        let resolved =
          false;


        let timeoutId;


        const cleanup =
          () => {
            window.removeEventListener(
              "message",
              handleMessage
            );


            if (
              timeoutId
            ) {
              window.clearTimeout(
                timeoutId
              );
            }
          };


        const handleMessage =
          (
            event
          ) => {
            if (
              event.source !==
              window
            ) {
              return;
            }


            if (
              event.origin !==
              window.location.origin
            ) {
              return;
            }


            const data =
              event.data;


            if (
              !data ||
              typeof data !==
              "object"
            ) {
              return;
            }


            if (
              data.source !==
              COMPANION_SOURCE
            ) {
              return;
            }


            if (
              data.type !==
              MESSAGE_TYPES.PONG
            ) {
              return;
            }


            if (
              resolved
            ) {
              return;
            }


            resolved =
              true;


            cleanup();


            console.log(
              "[RESYNQ] ✅ Browser Companion detected:",
              data
            );


            setCompanionData({
              browser:
                browserName,

              version:
                data.version ||
                "",

              autoSave:
                data.autoSave ===
                true,
            });


            localStorage.setItem(
              "resynqCompanionConnected",
              "true"
            );


            /*
             * IMPORTANT
             * --------------------------------------
             * Once the companion answers the PING,
             * automatically send the currently
             * logged-in RESYNQ DELIMa identity.
             */

            syncResynqIdentityToCompanion();


            setDetecting(
              false
            );


            setStep(
              3
            );
          };


        window.addEventListener(
          "message",
          handleMessage
        );


        console.log(
          "[RESYNQ] Checking Browser Companion..."
        );


        window.postMessage(
          {
            source:
              WEB_SOURCE,

            type:
              MESSAGE_TYPES.PING,
          },
          window.location.origin
        );


        timeoutId =
          window.setTimeout(
            () => {
              if (
                resolved
              ) {
                return;
              }


              resolved =
                true;


              cleanup();


              setDetecting(
                false
              );


              setDetectionError(
                copy.noDetectionText
              );


              console.warn(
                "[RESYNQ] Browser Companion was not detected."
              );
            },
            2000
          );
      },
      [
        browserName,
        copy.noDetectionText,
        detecting,
        syncResynqIdentityToCompanion,
      ]
    );


  /* =======================================================
     DASHBOARD
     ======================================================= */

  const handleDashboard =
    () => {
      navigate(
        "/dashboard"
      );
    };


  /* =======================================================
     MAYBE LATER
     ======================================================= */

  const handleMaybeLater =
    () => {
      sessionStorage.setItem(
        "resynqCompanionDeferred",
        "true"
      );


      navigate(
        "/dashboard"
      );
    };


  /* =======================================================
     LEFT CONTENT
     ======================================================= */

  const renderLeftContent =
    () => {
      if (
        step === 1
      ) {
        return (
          <>
            <div className="companion-left-copy">

              <h1>

                <span>
                  {
                    copy.overviewHeroBefore
                  }
                </span>

                <strong>
                  {
                    copy.overviewHeroAccent
                  }
                </strong>

              </h1>


              <p>
                {
                  copy.overviewHeroDescription
                }
              </p>

            </div>


            <section className="companion-benefits">

              <div className="companion-section-title">

                <h2>
                  {
                    copy.benefitsTitle
                  }
                </h2>

                <span />

              </div>


              <div className="companion-benefit-grid">

                <article>

                  <div className="companion-benefit-icon">
                    <CloudSaveIcon />
                  </div>


                  <div>

                    <strong>
                      {
                        copy.autoTitle
                      }
                    </strong>

                    <p>
                      {
                        copy.autoText
                      }
                    </p>

                  </div>

                </article>


                <article>

                  <div className="companion-benefit-icon">
                    <RestoreIcon />
                  </div>


                  <div>

                    <strong>
                      {
                        copy.restoreTitle
                      }
                    </strong>

                    <p>
                      {
                        copy.restoreText
                      }
                    </p>

                  </div>

                </article>


                <article>

                  <div className="companion-benefit-icon">
                    <ShieldIcon />
                  </div>


                  <div>

                    <strong>
                      {
                        copy.confidenceTitle
                      }
                    </strong>

                    <p>
                      {
                        copy.confidenceText
                      }
                    </p>

                  </div>

                </article>

              </div>

            </section>
          </>
        );
      }


      if (
        step === 2
      ) {
        return (
          <>
            <div className="companion-left-copy companion-install-left-copy">

              <h1>

                <span>
                  {
                    copy.installHeroBefore
                  }
                </span>

                <strong>
                  {
                    copy.installHeroAccent
                  }
                </strong>

              </h1>


              <p>
                {
                  copy.installHeroDescription
                }
              </p>

            </div>


            <div className="companion-install-visual">

              <div className="companion-browser-mock">

                <div className="companion-browser-top">

                  <i />
                  <i />
                  <i />

                  <span>
                    {
                      browserName ===
                      "Microsoft Edge"
                        ? "edge://extensions/"
                        : "chrome://extensions/"
                    }
                  </span>

                </div>


                <div className="companion-browser-body">

                  <img
                    src={
                      browserCompanionIcon
                    }
                    alt=""
                  />


                  <div className="companion-browser-mock-copy">

                    <strong>
                      RESYNQ
                    </strong>

                    <span>
                      Browser Companion
                    </span>

                  </div>


                  <span className="companion-load-button">
                    Load unpacked
                  </span>

                </div>

              </div>

            </div>


            <section className="companion-install-steps">

              <div className="companion-section-title">

                <h2>
                  {
                    copy.threeSteps
                  }
                </h2>

                <span />

              </div>


              <div className="companion-install-grid">

                <article>

                  <span className="companion-number">
                    1
                  </span>


                  <div>

                    <strong>
                      {
                        copy.installStep1
                      }
                    </strong>

                    <p>
                      {
                        copy.installStep1Text
                      }
                    </p>

                  </div>

                </article>


                <article>

                  <span className="companion-number">
                    2
                  </span>


                  <div>

                    <strong>
                      {
                        copy.installStep2
                      }
                    </strong>

                    <p>
                      {
                        copy.installStep2Text
                      }
                    </p>

                  </div>

                </article>


                <article>

                  <span className="companion-number">
                    3
                  </span>


                  <div>

                    <strong>
                      {
                        copy.installStep3
                      }
                    </strong>

                    <p>
                      {
                        copy.installStep3Text
                      }
                    </p>

                  </div>

                </article>

              </div>

            </section>
          </>
        );
      }


      return (
        <>
          <div className="companion-left-copy">

            <h1>

              <span>
                {
                  copy.readyBefore
                }
              </span>

              <strong>
                {
                  copy.readyAccent
                }
              </strong>

            </h1>


            <p>
              {
                copy.readyDescription
              }
            </p>

          </div>


          <div className="companion-ready-visual">

            <div className="companion-ready-laptop">

              <div className="companion-ready-screen">

                <img
                  src={
                    browserCompanionIcon
                  }
                  alt=""
                />

                <span>
                  RESYNQ
                </span>

                <strong>
                  CONNECTED
                </strong>

              </div>

            </div>

          </div>


          <section className="companion-ready-next">

            <div className="companion-section-title">

              <h2>
                {
                  copy.nextTitle
                }
              </h2>

              <span />

            </div>


            <div className="companion-ready-grid">

              <article>

                <img
                  src={
                    browserCompanionIcon
                  }
                  alt=""
                />


                <div>

                  <strong>
                    {
                      copy.installedTitle
                    }
                  </strong>

                  <p>
                    {
                      copy.installedText
                    }
                  </p>

                </div>

              </article>


              <article>

                <div className="companion-ready-shield">
                  <ShieldIcon />
                </div>


                <div>

                  <strong>
                    {
                      copy.protectedTitle
                    }
                  </strong>

                  <p>
                    {
                      copy.protectedText
                    }
                  </p>

                </div>

              </article>

            </div>

          </section>
        </>
      );
    };



  const renderRightContent =
    () => {
      if (
        step === 1
      ) {
        return (
          <>
            <header className="companion-panel-header">

              <h2>
                {
                  copy.setupTitleBefore
                }{" "}

                <span>
                  {
                    copy.setupTitleAccent
                  }
                </span>
              </h2>


              <p>
                {
                  copy.setupDescription
                }
              </p>

            </header>


            <section className="companion-feature-box">

              <div className="companion-feature-heading">

                <div className="companion-feature-main-icon">

                  <img
                    src={
                      browserCompanionIcon
                    }
                    alt=""
                  />

                </div>


                <div>

                  <h3>
                    {
                      copy.whatItDoes
                    }
                  </h3>

                  <p>
                    {
                      copy.lightweight
                    }
                  </p>

                </div>

              </div>


              <div className="companion-check-list">

                {[
                  copy.bullet1,
                  copy.bullet2,
                  copy.bullet3,
                  copy.bullet4,
                  copy.bullet5,
                ].map(
                  (
                    item
                  ) => (
                    <div
                      key={item}
                    >

                      <span>
                        <CheckIcon />
                      </span>

                      <p>
                        {item}
                      </p>

                    </div>
                  )
                )}

              </div>

            </section>


            <section className="companion-browser-box">

              <div className="companion-browser-heading">

                <div className="companion-browser-symbol">
                  ◎
                </div>


                <div>

                  <h3>
                    {
                      copy.supported
                    }
                  </h3>

                  <p>
                    {
                      copy.browserNote
                    }
                  </p>

                </div>

              </div>


              <div className="companion-browser-options">

                <div className="companion-browser-option">

                  <div className="companion-browser-logo">

                    <img
                      src={
                        chromeLogo
                      }
                      alt="Google Chrome"
                    />

                  </div>


                  <div className="companion-browser-copy">

                    <strong>
                      {
                        copy.chrome
                      }
                    </strong>

                    <small>
                      {
                        copy.chromium
                      }
                    </small>

                  </div>

                </div>


                <div className="companion-browser-option">

                  <div className="companion-browser-logo">

                    <img
                      src={
                        edgeLogo
                      }
                      alt="Microsoft Edge"
                    />

                  </div>


                  <div className="companion-browser-copy">

                    <strong>
                      {
                        copy.edge
                      }
                    </strong>

                    <small>
                      {
                        copy.chromium
                      }
                    </small>

                  </div>

                </div>

              </div>

            </section>


            <button
              type="button"
              className="companion-primary"
              onClick={() => {
                setDetectionError(
                  ""
                );

                setStep(
                  2
                );
              }}
            >

              <span>
                {
                  copy.start
                }
              </span>

              <ArrowIcon />

            </button>


            <button
              type="button"
              className="companion-secondary"
              onClick={
                handleMaybeLater
              }
            >
              {
                copy.later
              }
            </button>
          </>
        );
      }


      if (
        step === 2
      ) {
        return (
          <>
            <header className="companion-panel-header">

              <h2>
                {
                  copy.installPanelBefore
                }{" "}

                <span>
                  {
                    copy.installPanelAccent
                  }
                </span>
              </h2>


              <p>
                {
                  copy.installPanelDescription
                }
              </p>

            </header>


            <section className="companion-install-card">

              <div className="companion-install-card-icon">

                <img
                  src={
                    browserCompanionIcon
                  }
                  alt=""
                />

              </div>


              <div>

                <span className="companion-mini-label">
                  {
                    copy.prototypeLabel
                  }
                </span>


                <h3>
                  {
                    copy.prototypeTitle
                  }
                </h3>


                <p>
                  {
                    copy.prototypeText
                  }
                </p>

              </div>

            </section>


            <button
              type="button"
              className="companion-primary"
              onClick={
                copyExtensionsAddress
              }
            >

              <span>
                {
                  copied
                    ? copy.copied
                    : copy.copyAddress
                }
              </span>

              <ArrowIcon />

            </button>


            <div className="companion-address-tip">

              <span>
                {
                  browserName ===
                  "Microsoft Edge"
                    ? "edge://extensions/"
                    : "chrome://extensions/"
                }
              </span>

            </div>


            <button
              type="button"
              className="companion-secondary"
              disabled={
                detecting
              }
              onClick={
                detectCompanion
              }
            >
              {
                detecting
                  ? copy.checking
                  : copy.installed
              }
            </button>


            <button
              type="button"
              className="companion-text-button"
              onClick={() => {
                setDetectionError(
                  ""
                );

                setStep(
                  1
                );
              }}
            >
              ← {copy.backOverview}
            </button>


            <section
              className={[
                "companion-status-box",
                detectionError
                  ? "has-error"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >

              <div className="companion-info-icon">
                <InfoIcon />
              </div>


              <div>

                <strong>
                  {
                    copy.noDetection
                  }
                </strong>


                <p>
                  {
                    detectionError ||
                    copy.noDetectionText
                  }
                </p>

              </div>

            </section>
          </>
        );
      }


      return (
        <>
          <header className="companion-panel-header">

            <h2>
              {
                copy.connectedBefore
              }{" "}

              <span>
                {
                  copy.connectedAccent
                }
              </span>
            </h2>


            <p>
              {
                copy.connectedDescription
              }
            </p>

          </header>


          <section className="companion-connected-card">

            <div className="companion-connected-heading">

              <div className="companion-success-circle">
                ✓
              </div>


              <div>

                <h3>
                  {
                    copy.connectedCard
                  }
                </h3>

                <p>
                  {
                    copy.connectedCardText
                  }
                </p>

              </div>

            </div>


            <div className="companion-connected-divider" />


            {/* BROWSER */}

            <div className="companion-status-row">

              <span>
                {
                  copy.browser
                }
              </span>


              <div className="companion-browser-status">

                <img
                  src={
                    browserName ===
                    "Microsoft Edge"
                      ? edgeLogo
                      : chromeLogo
                  }
                  alt=""
                />


                <strong>
                  {
                    companionData.browser ||
                    browserName
                  }
                </strong>

              </div>

            </div>


            {/* VERSION */}

            {companionData.version && (
              <div className="companion-status-row">

                <span>
                  {
                    copy.version
                  }
                </span>


                <strong>
                  {
                    companionData.version
                  }
                </strong>

              </div>
            )}


            {/* COMPANION STATUS */}

            <div className="companion-status-row">

              <span>
                {
                  copy.status
                }
              </span>


              <strong className="companion-green-status">

                <i />

                {
                  copy.connected
                }

              </strong>

            </div>


            {/* AUTO SAVE */}

            <div className="companion-status-row">

              <span>
                {
                  copy.autoSave
                }
              </span>


              <strong className="companion-green-status">

                <i />

                {
                  companionData.autoSave
                    ? copy.enabled
                    : copy.ready
                }

              </strong>

            </div>


            {/* RESYNQ IDENTITY */}

            {identitySynced && (
              <div className="companion-status-row">

                <span>
                  {
                    copy.identity
                  }
                </span>


                <strong className="companion-green-status">

                  <i />

                  {
                    copy.synced
                  }

                </strong>

              </div>
            )}


            {/* EMAIL */}

            {identitySynced &&
              syncedEmail && (
                <div className="companion-status-row">

                  <span>
                    DELIMa
                  </span>


                  <strong>
                    {
                      syncedEmail
                    }
                  </strong>

                </div>
              )}

          </section>


          <section className="companion-next-box">

            <div className="companion-next-icon">
              ⚑
            </div>


            <div>

              <span>
                {
                  copy.next
                }
              </span>


              <h3>
                {
                  copy.nextPanelTitle
                }
              </h3>


              <p>
                {
                  copy.nextPanelText
                }
              </p>

            </div>

          </section>


          <button
            type="button"
            className="companion-primary"
            onClick={
              handleDashboard
            }
          >

            <span>
              {
                copy.dashboard
              }
            </span>

            <ArrowIcon />

          </button>
        </>
      );
    };


  return (
    <main
      className={`companion-setup-page companion-step-${step}`}
    >

      <div
        className="companion-background"
        style={{
          backgroundImage:
            `url(${
              step === 2
                ? installBackground
                : setupBackground
            })`,
        }}
      />


      <div className="companion-overlay" />

      <div className="companion-vignette" />



      <section className="companion-story">

        <button
          type="button"
          className="companion-brand"
          onClick={() =>
            navigate("/")
          }
        >

          <img
            src={
              resynqMark
            }
            alt=""
          />


          <span>
            RESYNQ
          </span>

        </button>


        {
          renderLeftContent()
        }


        <footer className="companion-footer">

          <span />

          <p>
            RESYNQ · PPD BESUT
          </p>

        </footer>

      </section>


      <section className="companion-main">

        <div className="companion-language">
          <LanguageToggle />
        </div>


        {step === 2 && (
          <button
            type="button"
            className="companion-back"
            onClick={() => {
              setDetectionError(
                ""
              );

              setStep(
                1
              );
            }}
            aria-label="Back"
          >
            ←
          </button>
        )}


        <div className="companion-panel">

          <div className="companion-panel-glow" />


          <div className="companion-panel-inner">

            <CompanionStepper
              step={step}
              copy={copy}
            />


            <div className="companion-divider" />


            {
              renderRightContent()
            }

          </div>

        </div>

      </section>

    </main>
  );
}


export default ExtensionSetup;
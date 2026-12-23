import {
  useNavigate,
} from "react-router-dom";

import LanguageToggle
  from "../components/LanguageToggle.jsx";

import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import resynqMark
  from "../assets/resynq-mark.png";

import "../styles/landing.css";


/* =========================================================
   ICONS
   ========================================================= */

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


function CloudSaveIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <path
        d="M9.5 23.5h13.8a5.2 5.2 0 0 0 .9-10.3A8.7 8.7 0 0 0 7.6 11a6.3 6.3 0 0 0 1.9 12.5Z"
      />
      <path d="M16 12.5v8" />
      <path d="m12.8 15.8 3.2-3.3 3.2 3.3" />
    </svg>
  );
}


function RecoverIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <path d="M7.2 10.5V5.8" />
      <path d="M7.2 10.5h4.7" />
      <path
        d="M8.1 9.3A10.5 10.5 0 1 1 6 18"
      />
    </svg>
  );
}


function ShieldIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <path
        d="M16 3.8 26 7.5v7.7c0 6.3-4.1 10.5-10 13-5.9-2.5-10-6.7-10-13V7.5l10-3.7Z"
      />
      <path d="m11.6 15.8 3 3 6-6" />
    </svg>
  );
}


/* =========================================================
   LANDING PAGE
   ========================================================= */

function Landing() {
  const navigate =
    useNavigate();

  const {
    language,
  } =
    useLanguage();


  /* =======================================================
     TRANSLATIONS
     ======================================================= */

  const translations = {
    EN: {
      about:
        "About",

      features:
        "Features",

      help:
        "Help",

      signIn:
        "Sign In",

      eyebrow:
        "RECOVER • RESUME • RESYNQ",

      heroLineOne:
        "Your Educational",

      heroLineTwo:
        "Records,",

      heroAccent:
        "Always Within Reach.",

      description:
        "RESYNQ protects your reading progress and records, keeping them safe even when AINS is unavailable.",

      getStarted:
        "Get Started",

      learnMore:
        "Learn More",

      featureOneTitle:
        "Auto-Save Progress",

      featureOneText:
        "Protect your reading progress automatically while you work.",

      featureTwoTitle:
        "Recover Anytime",

      featureTwoText:
        "Restore your saved progress and continue where you left off.",

      featureThreeTitle:
        "Secure & Private",

      featureThreeText:
        "Records are matched securely using your DELIMa identity.",

      sideLabelOne:
        "BACKUP",

      sideLabelTwo:
        "RECOVER",

      sideLabelThree:
        "CONTINUE",
    },

    BM: {
      about:
        "Tentang",

      features:
        "Ciri",

      help:
        "Bantuan",

      signIn:
        "Log Masuk",

      eyebrow:
        "PULIH • SAMBUNG • RESYNQ",

      heroLineOne:
        "Rekod Pendidikan",

      heroLineTwo:
        "Anda,",

      heroAccent:
        "Sentiasa Dalam Jangkauan.",

      description:
        "RESYNQ melindungi kemajuan bacaan dan rekod anda supaya kekal selamat walaupun AINS tidak tersedia.",

      getStarted:
        "Mulakan",

      learnMore:
        "Ketahui Lebih Lanjut",

      featureOneTitle:
        "Auto-Simpan Kemajuan",

      featureOneText:
        "Lindungi kemajuan bacaan secara automatik semasa anda mengisi.",

      featureTwoTitle:
        "Pulih Bila-Bila Masa",

      featureTwoText:
        "Pulihkan kemajuan yang disimpan dan sambung dari tempat terakhir.",

      featureThreeTitle:
        "Selamat & Peribadi",

      featureThreeText:
        "Rekod dipadankan secara selamat menggunakan identiti DELIMa anda.",

      sideLabelOne:
        "SIMPAN",

      sideLabelTwo:
        "PULIH",

      sideLabelThree:
        "SAMBUNG",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];


  /* =======================================================
     FEATURE DATA
     ======================================================= */

  const features = [
    {
      id:
        "autosave",

      icon:
        <CloudSaveIcon />,

      title:
        copy.featureOneTitle,

      description:
        copy.featureOneText,
    },

    {
      id:
        "recover",

      icon:
        <RecoverIcon />,

      title:
        copy.featureTwoTitle,

      description:
        copy.featureTwoText,
    },

    {
      id:
        "secure",

      icon:
        <ShieldIcon />,

      title:
        copy.featureThreeTitle,

      description:
        copy.featureThreeText,
    },
  ];


  /* =======================================================
     SCROLL TO FEATURES
     ======================================================= */

  const scrollToFeatures =
    () => {

      document
        .getElementById(
          "landing-features"
        )
        ?.scrollIntoView({
          behavior:
            "smooth",

          block:
            "center",
        });
    };


  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <main className="landing-page">

      {/* ===================================================
          BACKGROUND
          =================================================== */}

      <div
        className="landing-background"
        aria-hidden="true"
      />

      <div
        className="landing-overlay"
        aria-hidden="true"
      />

      <div
        className="landing-light-glow"
        aria-hidden="true"
      />


      {/* ===================================================
          HEADER
          =================================================== */}

      <header className="landing-header">

        <button
          type="button"
          className="landing-brand"
          onClick={() =>
            window.scrollTo({
              top:
                0,

              behavior:
                "smooth",
            })
          }
          aria-label="RESYNQ home"
        >

          <img
            src={resynqMark}
            alt=""
            className="landing-brand-mark"
          />

          <span className="landing-brand-name">
            RESYNQ
          </span>

        </button>


        <nav
          className="landing-navigation"
          aria-label="Main navigation"
        >

          <button
            type="button"
            onClick={() =>
              window.scrollTo({
                top:
                  0,

                behavior:
                  "smooth",
              })
            }
          >
            {copy.about}
          </button>


          <button
            type="button"
            onClick={scrollToFeatures}
          >
            {copy.features}
          </button>


          <button
            type="button"
            onClick={scrollToFeatures}
          >
            {copy.help}
          </button>


          <button
            type="button"
            className="landing-signin"
            onClick={() =>
              navigate(
                "/login"
              )
            }
          >
            {copy.signIn}
          </button>


          <span className="landing-nav-separator" />


          <div className="landing-language">
            <LanguageToggle />
          </div>

        </nav>

      </header>


      {/* ===================================================
          HERO
          =================================================== */}

      <section className="landing-hero">

        <div className="landing-copy">

          <div className="landing-eyebrow">

            <span className="landing-eyebrow-line" />

            <p>
              {copy.eyebrow}
            </p>

          </div>


          <h1>

            <span>
              {copy.heroLineOne}
            </span>

            <span>
              {copy.heroLineTwo}
            </span>

            <em>
              {copy.heroAccent}
            </em>

          </h1>


          <p className="landing-description">
            {copy.description}
          </p>


          <div className="landing-actions">

            <button
              type="button"
              className="landing-primary-button"
              onClick={() =>
                navigate(
                  "/register"
                )
              }
            >

              <span>
                {copy.getStarted}
              </span>

              <ArrowRightIcon />

            </button>


            <button
              type="button"
              className="landing-secondary-button"
              onClick={scrollToFeatures}
            >
              {copy.learnMore}
            </button>

          </div>

        </div>


        {/* ===============================================
            SIDE WORDMARK
            =============================================== */}

        <aside
          className="landing-side-message"
          aria-hidden="true"
        >

          <span />

          <p>
            {copy.sideLabelOne}
          </p>

          <p>
            {copy.sideLabelTwo}
          </p>

          <p>
            {copy.sideLabelThree}
          </p>

        </aside>

      </section>


      {/* ===================================================
          DECORATIVE WAVE
          =================================================== */}

      <div
        className="landing-wave"
        aria-hidden="true"
      >
        <span className="landing-wave-one" />
        <span className="landing-wave-two" />
        <span className="landing-wave-three" />
      </div>


      {/* ===================================================
          FEATURE PANEL
          =================================================== */}

      <section
        id="landing-features"
        className="landing-features"
      >

        {
          features.map(
            (
              feature,
              index
            ) => (

              <article
                className="landing-feature"
                key={feature.id}
              >

                <div className="landing-feature-icon">
                  {feature.icon}
                </div>


                <div className="landing-feature-content">

                  <strong>
                    {feature.title}
                  </strong>

                  <p>
                    {feature.description}
                  </p>

                </div>


                <span
                  className="landing-feature-small-arrow"
                  aria-hidden="true"
                >
                  <ArrowRightIcon />
                </span>


                {
                  index <
                    features.length -
                      1 && (

                    <span
                      className="landing-feature-divider"
                      aria-hidden="true"
                    />

                  )
                }

              </article>

            )
          )
        }

      </section>

    </main>
  );
}


export default Landing;
import { useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";

import LanguageToggle from "../components/LanguageToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

import resynqMark from "../assets/resynq-mark.png";

import "../styles/welcome.css";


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


function Welcome() {
  const navigate = useNavigate();

  const {
    language,
  } = useLanguage();


  useLayoutEffect(() => {
    const previousRestoration =
      window.history.scrollRestoration;

    window.history.scrollRestoration =
      "manual";

    window.scrollTo(0, 0);

    return () => {
      window.history.scrollRestoration =
        previousRestoration;
    };
  }, []);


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

      kicker:
        "RECOVER • RESUME • RESYNQ",

      heroOne:
        "Your Educational",

      heroTwo:
        "Records,",

      heroAccent:
        "Always Within Reach.",

      description:
        "RESYNQ protects your reading progress and records, keeping them safe even when AINS is unavailable.",

      getStarted:
        "Get Started",

      learnMore:
        "Learn More",

      autoSaveTitle:
        "Auto-Save Progress",

      autoSaveDescription:
        "Your reading progress is protected automatically while you work.",

      recoverTitle:
        "Recover Anytime",

      recoverDescription:
        "Restore your protected progress and continue from where you stopped.",

      continueTitle:
        "Continue Seamlessly",

      continueDescription:
        "Resume your reading journey without entering the same information again.",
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

      kicker:
        "PULIH • SAMBUNG • RESYNQ",

      heroOne:
        "Rekod Pendidikan",

      heroTwo:
        "Anda,",

      heroAccent:
        "Sentiasa Dalam Jangkauan.",

      description:
        "RESYNQ melindungi kemajuan bacaan dan rekod anda supaya kekal selamat walaupun AINS tidak tersedia.",

      getStarted:
        "Mulakan",

      learnMore:
        "Ketahui Lebih Lanjut",

      autoSaveTitle:
        "Auto-Simpan Kemajuan",

      autoSaveDescription:
        "Kemajuan bacaan anda dilindungi secara automatik semasa anda bekerja.",

      recoverTitle:
        "Pulih Bila-Bila Masa",

      recoverDescription:
        "Pulihkan kemajuan yang dilindungi dan sambung dari tempat terakhir anda berhenti.",

      continueTitle:
        "Sambung Dengan Mudah",

      continueDescription:
        "Teruskan perjalanan bacaan tanpa perlu memasukkan maklumat yang sama sekali lagi.",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];


  const features = [
    {
      id:
        "autosave",

      image:
        "/welcome/feature-autosave.png",

      title:
        copy.autoSaveTitle,

      description:
        copy.autoSaveDescription,
    },

    {
      id:
        "recover",

      image:
        "/welcome/feature-recover.png",

      title:
        copy.recoverTitle,

      description:
        copy.recoverDescription,
    },

    {
      id:
        "continue",

      image:
        "/welcome/feature-continue.png",

      title:
        copy.continueTitle,

      description:
        copy.continueDescription,
    },
  ];


  const scrollTop = () => {
    window.scrollTo({
      top:
        0,

      behavior:
        "smooth",
    });
  };


  const focusFeatures = () => {
    document
      .getElementById(
        "welcome-features"
      )
      ?.scrollIntoView({
        behavior:
          "smooth",

        block:
          "end",
      });
  };


  return (
    <main className="welcome-page">

      <section className="welcome-hero">

        <div
          className="welcome-background"
          aria-hidden="true"
        />

        <div
          className="welcome-overlay"
          aria-hidden="true"
        />


        {/* =================================================
            HEADER
            ================================================= */}

        <header className="welcome-header">

          <button
            type="button"
            className="welcome-brand"
            onClick={scrollTop}
            aria-label="RESYNQ home"
          >

            <img
              src={resynqMark}
              alt=""
              className="welcome-brand-logo"
            />

            <span className="welcome-brand-name">
              RESYNQ
            </span>

            <span
              className="welcome-brand-divider"
              aria-hidden="true"
            />

          </button>


          <nav
            className="welcome-navigation"
            aria-label="Main navigation"
          >

            <button
              type="button"
              className="welcome-nav-link"
              onClick={scrollTop}
            >
              {copy.about}
            </button>


            <button
              type="button"
              className="welcome-nav-link"
              onClick={focusFeatures}
            >
              {copy.features}
            </button>


            <button
              type="button"
              className="welcome-nav-link"
              onClick={focusFeatures}
            >
              {copy.help}
            </button>


            <button
              type="button"
              className="welcome-signin-button"
              onClick={() =>
                navigate("/login")
              }
            >
              {copy.signIn}
            </button>


            <div className="welcome-language-control">
              <LanguageToggle />
            </div>

          </nav>

        </header>


        {/* =================================================
            HERO COPY
            ================================================= */}

        <div className="welcome-hero-content">

          <div className="welcome-copy">

            <div className="welcome-kicker">

              <span>
                {copy.kicker}
              </span>

              <i />

            </div>


            <h1>

              <span>
                {copy.heroOne}
              </span>

              <span>
                {copy.heroTwo}
              </span>

              <em>
                {copy.heroAccent}
              </em>

            </h1>


            <p className="welcome-description">
              {copy.description}
            </p>


            <div className="welcome-actions">

              <button
                type="button"
                className="welcome-primary-button"
                onClick={() =>
                  navigate("/register")
                }
              >

                <span>
                  {copy.getStarted}
                </span>

                <ArrowRightIcon />

              </button>


              <button
                type="button"
                className="welcome-secondary-button"
                onClick={focusFeatures}
              >
                {copy.learnMore}
              </button>

            </div>

          </div>

        </div>


        {/* =================================================
            TRANSPARENT FEATURES
            ================================================= */}

        <section
          id="welcome-features"
          className="welcome-feature-strip"
        >

          <div className="welcome-feature-inner">

            {features.map(
              (
                feature,
                index
              ) => (

                <article
                  className="welcome-feature"
                  key={feature.id}
                >

                  <div className="welcome-feature-icon">

                    <img
                      src={feature.image}
                      alt=""
                    />

                  </div>


                  <div className="welcome-feature-copy">

                    <h2>
                      {feature.title}
                    </h2>

                    <p>
                      {feature.description}
                    </p>

                  </div>


                  {index <
                    features.length -
                      1 && (

                    <span
                      className="welcome-feature-divider"
                      aria-hidden="true"
                    />

                  )}

                </article>

              )
            )}

          </div>

        </section>

      </section>

    </main>
  );
}


export default Welcome;
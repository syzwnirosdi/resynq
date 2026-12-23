import React, {
  useMemo,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";


import ResynqBrand from "../components/ResynqBrand.jsx";
import LanguageToggle from "../components/LanguageToggle.jsx";
import StepIndicator from "../components/StepIndicator.jsx";



import {
  useLanguage,
} from "../context/LanguageContext.jsx";


import completeBackground from "../assets/login-bg-premium.png";

import browserCompanionIcon
  from "../assets/icons/browser-companion-gold.png";


import "../styles/onboarding.css";
import "../styles/onboarding-complete.css";


const readJSON = (
  storage,
  key
) => {
  try {
    const value =
      storage.getItem(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value);
  } catch {
    return null;
  }
};



const DashboardIcon = () => (
  <svg
    viewBox="0 0 64 64"
    aria-hidden="true"
    className="complete-dashboard-svg"
  >
    <rect
      x="9"
      y="11"
      width="46"
      height="32"
      rx="4"
    />

    <path d="M5 51h54" />

    <path d="M22 51l5-8h10l5 8" />
  </svg>
);


function OnboardingComplete() {
  const navigate =
    useNavigate();

  const location =
    useLocation();


  const {
    language,
  } = useLanguage();



  const storedUser =
    readJSON(
      localStorage,
      "resynqUser"
    ) || {};


  const storedSchool =
    readJSON(
      sessionStorage,
      "resynqSelectedSchool"
    ) || {};


  const registrationDraft =
    readJSON(
      sessionStorage,
      "resynqRegistrationDraft"
    ) || {};



  const account =
    useMemo(
      () => {
        const state =
          location.state || {};


        const stateUser =
          state.user ||
          state.data?.user ||
          {};


        const stateSchool =
          state.school ||
          stateUser.school ||
          {};


        const localSchool =
          storedUser.school ||
          {};


        const draftSchool =
          registrationDraft.school ||
          registrationDraft.selectedSchool ||
          {};


        const email =
          stateUser.email ||
          storedUser.email ||
          registrationDraft.email ||
          "";


        const fullName =
          stateUser.fullName ||
          stateUser.full_name ||
          storedUser.fullName ||
          storedUser.full_name ||
          registrationDraft.fullName ||
          registrationDraft.full_name ||
          "";


        const schoolName =
          stateSchool.name ||
          stateSchool.school_name ||
          stateUser.schoolName ||
          stateUser.school_name ||

          localSchool.name ||
          localSchool.school_name ||
          storedUser.schoolName ||
          storedUser.school_name ||

          storedSchool.name ||
          storedSchool.school_name ||

          draftSchool.name ||
          draftSchool.school_name ||

          registrationDraft.schoolName ||
          registrationDraft.school_name ||
          "";


        const schoolCode =
          stateSchool.code ||
          stateSchool.school_code ||
          stateUser.schoolCode ||
          stateUser.school_code ||

          localSchool.code ||
          localSchool.school_code ||
          storedUser.schoolCode ||
          storedUser.school_code ||

          storedSchool.code ||
          storedSchool.school_code ||

          draftSchool.code ||
          draftSchool.school_code ||

          registrationDraft.schoolCode ||
          registrationDraft.school_code ||
          "";


        const rawDistrict =
          stateSchool.district ||
          stateUser.district ||

          localSchool.district ||
          storedUser.district ||

          storedSchool.district ||

          draftSchool.district ||
          registrationDraft.district ||

          "Besut";


        let district =
          String(
            rawDistrict
          ).trim();


        if (
          district &&
          !district
            .toLowerCase()
            .startsWith("ppd")
        ) {
          district =
            `PPD ${district}`;
        }


        return {
          fullName,
          email,
          schoolName,
          schoolCode,
          district,
        };
      },
      [
        location.state,
        storedUser,
        storedSchool,
        registrationDraft,
      ]
    );


  const translations = {
    EN: {
      kicker:
        "RECOVER • RESUME • RESYNQ",

      heroFirst:
        "Ready to continue",

      heroAccent:
        "with confidence.",

      heroDescription:
        "Your RESYNQ account is ready. Your school is linked, your workspace is prepared, and everything you need is now within reach.",

      whatsNext:
        "What’s next",

      installTitle:
        "Install Browser Companion",

      installDescription:
        "Bring RESYNQ auto-save and recovery support directly into your browser while using supported educational forms.",

      dashboardTitle:
        "Start from Dashboard",

      dashboardDescription:
        "View your records, backup activity and recovery tools together in one place.",

      eyebrow:
        "REGISTRATION COMPLETE",

      headingFirst:
        "You’re",

      headingAccent:
        "All Set.",

      intro:
        "Your RESYNQ account and selected school are now successfully linked.",

      accountCreated:
        "Account created successfully",

      accountReady:
        "Your RESYNQ workspace is ready.",

      email:
        "DELIMa Email",

      selectedSchool:
        "Selected School",

      schoolCode:
        "School Code",

      district:
        "District",

      unavailable:
        "Not available",

      nextStep:
        "NEXT STEP",

      companionTitle:
        "Set Up Browser Companion",

      companionDescription:
        "Connect the Browser Companion to enable RESYNQ auto-save and restore support while you work.",

      setupButton:
        "Set Up Browser Companion",

      or:
        "or",

      dashboardButton:
        "Go to Dashboard",

      later:
        "Browser Companion can also be set up later from your dashboard.",
    },


    BM: {
      kicker:
        "PULIH • SAMBUNG • RESYNQ",

      heroFirst:
        "Bersedia untuk meneruskan",

      heroAccent:
        "dengan yakin.",

      heroDescription:
        "Akaun RESYNQ anda sudah tersedia. Sekolah telah dipautkan, ruang kerja telah disediakan, dan semuanya kini berada dalam jangkauan anda.",

      whatsNext:
        "Apa seterusnya",

      installTitle:
        "Pasang Browser Companion",

      installDescription:
        "Bawa sokongan auto-simpan dan pemulihan RESYNQ terus ke pelayar semasa menggunakan borang pendidikan yang disokong.",

      dashboardTitle:
        "Mulakan dari Dashboard",

      dashboardDescription:
        "Lihat rekod, aktiviti sandaran dan alat pemulihan anda dalam satu tempat.",

      eyebrow:
        "PENDAFTARAN SELESAI",

      headingFirst:
        "Anda",

      headingAccent:
        "Sudah Bersedia.",

      intro:
        "Akaun RESYNQ dan sekolah pilihan anda kini telah berjaya dipautkan.",

      accountCreated:
        "Akaun berjaya dicipta",

      accountReady:
        "Ruang kerja RESYNQ anda kini tersedia.",

      email:
        "E-mel DELIMa",

      selectedSchool:
        "Sekolah Dipilih",

      schoolCode:
        "Kod Sekolah",

      district:
        "Daerah",

      unavailable:
        "Tidak tersedia",

      nextStep:
        "LANGKAH SETERUSNYA",

      companionTitle:
        "Sediakan Browser Companion",

      companionDescription:
        "Sambungkan Browser Companion untuk mengaktifkan fungsi auto-simpan dan pemulihan RESYNQ semasa anda bekerja.",

      setupButton:
        "Sediakan Browser Companion",

      or:
        "atau",

      dashboardButton:
        "Pergi ke Dashboard",

      later:
        "Browser Companion juga boleh disediakan kemudian melalui dashboard anda.",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];



  const goToExtensionSetup =
    () => {
      navigate(
        "/extension-setup"
      );
    };


  const goToDashboard =
    () => {
      navigate(
        "/dashboard"
      );
    };



  return (
    <main className="resynq-onboarding-page resynq-complete-page">


      <div
        className="resynq-onboarding-background"
        style={{
          backgroundImage:
            `url(${completeBackground})`,
        }}
      />


      <div className="resynq-onboarding-overlay" />

      <div className="resynq-onboarding-vignette" />


      <section className="resynq-onboarding-story complete-story">

        {/* BRAND */}

        <div className="complete-brand">
          <ResynqBrand />
        </div>


        {/* HERO */}

        <div className="complete-story-copy">

          <p className="complete-kicker">
            {copy.kicker}
          </p>


          <h1 className="complete-hero-heading">

            <span>
              {copy.heroFirst}
            </span>

            <strong>
              {copy.heroAccent}
            </strong>

          </h1>


          <p className="complete-hero-description">
            {copy.heroDescription}
          </p>

        </div>


        <section className="complete-next-section">

          <header className="complete-next-heading">

            <h2>
              {copy.whatsNext}
            </h2>

            <span />

          </header>


          <div className="complete-next-grid">

            {/* BROWSER COMPANION */}

            <button
              type="button"
              className="
                complete-next-card
                complete-next-card-featured
              "
              onClick={
                goToExtensionSetup
              }
            >

              <div className="complete-next-image">

                <img
                  src={
                    browserCompanionIcon
                  }
                  alt=""
                />

              </div>


              <div className="complete-next-card-copy">

                <strong>
                  {copy.installTitle}
                </strong>

                <p>
                  {
                    copy.installDescription
                  }
                </p>

              </div>


              <span className="complete-round-arrow">
                →
              </span>

            </button>


            {/* DASHBOARD */}

            <button
              type="button"
              className="complete-next-card"
              onClick={
                goToDashboard
              }
            >

              <div className="complete-dashboard-image">

                <DashboardIcon />

              </div>


              <div className="complete-next-card-copy">

                <strong>
                  {copy.dashboardTitle}
                </strong>

                <p>
                  {
                    copy.dashboardDescription
                  }
                </p>

              </div>


              <span className="complete-round-arrow">
                →
              </span>

            </button>

          </div>

        </section>


        {/* FOOTER */}

        <footer className="complete-story-footer">

          <span />

          <p>
            RESYNQ · PPD BESUT
          </p>

        </footer>

      </section>


      <section className="resynq-onboarding-main complete-main">

        {/* LANGUAGE */}

        <div className="resynq-onboarding-language">
          <LanguageToggle />
        </div>


        <div className="resynq-onboarding-panel complete-panel">

          <div className="resynq-onboarding-card-glow" />


          <div className="resynq-onboarding-panel-inner complete-panel-inner">


            <StepIndicator
              currentStep={3}
              language={language}
            />


            <div className="resynq-onboarding-divider" />

            <header className="complete-panel-header">

              <p className="complete-panel-eyebrow">
                {copy.eyebrow}
              </p>


              <h2>

                {copy.headingFirst}

                {" "}

                <span>
                  {copy.headingAccent}
                </span>

              </h2>


              <p className="complete-panel-description">
                {copy.intro}
              </p>

            </header>


            <section className="complete-account-card">

              <div className="complete-success-header">

                <div className="complete-success-icon">
                  ✓
                </div>


                <div className="complete-success-copy">

                  <strong>
                    {copy.accountCreated}
                  </strong>


                  <p>
                    {copy.accountReady}
                  </p>

                </div>

              </div>


              <div className="complete-account-divider" />


              <div className="complete-account-details">

                {/* EMAIL */}

                <div className="complete-account-row">

                  <span>
                    {copy.email}
                  </span>


                  <strong>
                    {
                      account.email ||
                      copy.unavailable
                    }
                  </strong>

                </div>


                {/* SCHOOL */}

                <div className="complete-account-row">

                  <span>
                    {
                      copy.selectedSchool
                    }
                  </span>


                  <strong>
                    {
                      account.schoolName ||
                      copy.unavailable
                    }
                  </strong>

                </div>


                {/* SCHOOL CODE */}

                <div className="complete-account-row">

                  <span>
                    {copy.schoolCode}
                  </span>


                  <strong>
                    {
                      account.schoolCode ||
                      copy.unavailable
                    }
                  </strong>

                </div>


                {/* DISTRICT */}

                <div className="complete-account-row">

                  <span>
                    {copy.district}
                  </span>


                  <strong>
                    {
                      account.district ||
                      "PPD Besut"
                    }
                  </strong>

                </div>

              </div>

            </section>

            <section className="complete-companion-card">

              <div className="complete-companion-icon">

                <div className="complete-icon-glow" />


                <img
                  src={
                    browserCompanionIcon
                  }
                  alt=""
                />

              </div>


              <div className="complete-companion-copy">

                <span>
                  {copy.nextStep}
                </span>


                <h3>
                  {copy.companionTitle}
                </h3>


                <p>
                  {
                    copy.companionDescription
                  }
                </p>

              </div>

            </section>


            {/* ===============================================
                PRIMARY CTA
                =============================================== */}

            <button
              type="button"
              className="complete-primary-button"
              onClick={
                goToExtensionSetup
              }
            >

              <span>
                {copy.setupButton}
              </span>


              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14" />
                <path d="m14 7 5 5-5 5" />
              </svg>

            </button>


            {/* OR */}

            <div className="complete-or">

              <span />

              <small>
                {copy.or}
              </small>

              <span />

            </div>


            <button
              type="button"
              className="complete-dashboard-button"
              onClick={
                goToDashboard
              }
            >
              {copy.dashboardButton}
            </button>


            <p className="complete-later-copy">
              {copy.later}
            </p>

          </div>

        </div>

      </section>

    </main>
  );
}


export default OnboardingComplete;
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import LanguageToggle from "../components/LanguageToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

import resynqMark from "../assets/resynq-mark.png";
import registerBackground from "../assets/register-bg-campus.png";

import autosaveIcon from "../assets/icons/autosave.png";
import recoverIcon from "../assets/icons/recover.png";
import secureIcon from "../assets/icons/secure-identity.png";

import "../styles/register.css";


/* =========================================================
   ICONS
   ========================================================= */

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}


function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}


function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="10" width="14" height="11" rx="2.2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}


function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m3 3 18 18" />
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.8 4.3A10.6 10.6 0 0 1 12 4c5.5 0 9 5 9 5a15 15 0 0 1-3.1 3.7" />
        <path d="M6.6 6.6C4.3 8 3 10 3 10s3.5 5 9 5c1.3 0 2.5-.3 3.5-.7" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}


function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


/* =========================================================
   REGISTER
   ========================================================= */

function Register() {
  const navigate = useNavigate();

  const {
    language,
    setLanguage,
  } = useLanguage();


  /* =========================================================
     TRANSLATIONS
     ========================================================= */

  const translations = {
    EN: {
      brandTagline: "BACKUP • RECOVER • CONTINUE",

      heroTop: "Create Your",
      heroBrand: "RESYNQ",
      heroEnd: "Account",

      heroDescription:
        "Your educational records, safely protected. Create your RESYNQ account and keep your reading journey always within reach.",

      autoSave: "Auto-Save Progress",
      autoSaveDescription:
        "Your reading progress is protected automatically, even when you're offline.",

      recover: "Recover Anytime",
      recoverDescription:
        "Continue from where you left off without repeating your progress.",

      secure: "Secure Identity",
      secureDescription:
        "Your records are securely matched using your DELIMa identity.",

      createAccount: "Create Account",
      selectSchool: "Select School",
      complete: "Complete",

      title: "Create Your RESYNQ Account",

      subtitle:
        "Enter your account details first. Your RESYNQ account will only be created after you select your school.",

      fullName: "Full Name",
      fullNamePlaceholder: "Enter your full name",

      email: "DELIMa Email",
      emailPlaceholder: "name@moe-dl.edu.my",

      emailHelper:
        "Use the same DELIMa email associated with your AINS account.",

      password: "Password",
      passwordPlaceholder: "Create a strong password",

      confirmPassword: "Confirm Password",
      confirmPasswordPlaceholder: "Re-enter your password",

      termsStart: "I agree to the",
      terms: "Terms of Service",
      and: "and",
      privacy: "Privacy Policy",

      continue: "Continue",

      existing: "Already have an account?",
      signIn: "Sign In",

      missingFields:
        "Please complete all required fields.",

      invalidEmail:
        "Please enter a valid DELIMa email ending with @moe-dl.edu.my.",

      passwordTooShort:
        "Password must contain at least 8 characters.",

      passwordMismatch:
        "The passwords do not match.",

      termsRequired:
        "Please agree to the Terms of Service and Privacy Policy.",

      showPassword: "Show password",
      hidePassword: "Hide password",
    },


    BM: {
      brandTagline: "SANDAR • PULIH • SAMBUNG",

      heroTop: "Cipta Akaun",
      heroBrand: "RESYNQ",
      heroEnd: "Anda",

      heroDescription:
        "Rekod pendidikan anda sentiasa dilindungi. Cipta akaun RESYNQ dan pastikan perjalanan bacaan anda sentiasa dalam jangkauan.",

      autoSave: "Auto-Simpan Kemajuan",
      autoSaveDescription:
        "Kemajuan bacaan anda dilindungi secara automatik walaupun ketika luar talian.",

      recover: "Pulih Bila-Bila Masa",
      recoverDescription:
        "Sambung semula dari tempat anda berhenti tanpa mengisi semula rekod yang sama.",

      secure: "Identiti Selamat",
      secureDescription:
        "Rekod anda dipadankan dengan selamat menggunakan identiti DELIMa.",

      createAccount: "Cipta Akaun",
      selectSchool: "Pilih Sekolah",
      complete: "Selesai",

      title: "Cipta Akaun RESYNQ Anda",

      subtitle:
        "Masukkan maklumat akaun anda terlebih dahulu. Akaun RESYNQ hanya akan dicipta selepas anda memilih sekolah.",

      fullName: "Nama Penuh",
      fullNamePlaceholder: "Masukkan nama penuh anda",

      email: "E-mel DELIMa",
      emailPlaceholder: "nama@moe-dl.edu.my",

      emailHelper:
        "Gunakan e-mel DELIMa yang sama dengan akaun AINS anda.",

      password: "Kata Laluan",
      passwordPlaceholder: "Cipta kata laluan yang kukuh",

      confirmPassword: "Sahkan Kata Laluan",
      confirmPasswordPlaceholder: "Masukkan semula kata laluan",

      termsStart: "Saya bersetuju dengan",
      terms: "Terma Perkhidmatan",
      and: "dan",
      privacy: "Dasar Privasi",

      continue: "Teruskan",

      existing: "Sudah mempunyai akaun?",
      signIn: "Log Masuk",

      missingFields:
        "Sila lengkapkan semua ruangan yang diperlukan.",

      invalidEmail:
        "Sila gunakan e-mel DELIMa yang sah dan berakhir dengan @moe-dl.edu.my.",

      passwordTooShort:
        "Kata laluan mestilah sekurang-kurangnya 8 aksara.",

      passwordMismatch:
        "Kata laluan tidak sepadan.",

      termsRequired:
        "Sila bersetuju dengan Terma Perkhidmatan dan Dasar Privasi.",

      showPassword: "Tunjukkan kata laluan",
      hidePassword: "Sembunyikan kata laluan",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];


  /* =========================================================
     STATE
     ========================================================= */

  const [
    formData,
    setFormData,
  ] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });


  const [
    agreedToTerms,
    setAgreedToTerms,
  ] = useState(false);


  const [
    showPassword,
    setShowPassword,
  ] = useState(false);


  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);


  const [
    error,
    setError,
  ] = useState("");


  /* =========================================================
     RESTORE REGISTRATION DRAFT
     ========================================================= */

  useEffect(() => {
    try {
      const savedDraft =
        sessionStorage.getItem(
          "resynqRegistrationDraft"
        );


      if (!savedDraft) {
        return;
      }


      const draft =
        JSON.parse(savedDraft);


      setFormData({
        fullName:
          draft.fullName || "",

        email:
          draft.email || "",

        password:
          draft.password || "",

        confirmPassword:
          draft.password || "",
      });


      if (
        draft.preferredLanguage === "BM" ||
        draft.preferredLanguage === "EN"
      ) {
        setLanguage(
          draft.preferredLanguage
        );
      }


      if (
        draft.agreedToTerms === true
      ) {
        setAgreedToTerms(true);
      }

    } catch (restoreError) {
      console.error(
        "Unable to restore registration draft:",
        restoreError
      );


      sessionStorage.removeItem(
        "resynqRegistrationDraft"
      );
    }
  }, [setLanguage]);


  /* =========================================================
     INPUT CHANGE
     ========================================================= */

  const handleChange = (
    event
  ) => {
    const {
      name,
      value,
    } = event.target;


    setFormData(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );


    if (error) {
      setError("");
    }
  };


  /* =========================================================
     DELIMA EMAIL
     ========================================================= */

  const isValidDelimaEmail = (
    email
  ) => {
    return /^[a-zA-Z0-9._%+-]+@moe-dl\.edu\.my$/i.test(
      email.trim()
    );
  };


  /* =========================================================
     SUBMIT STEP 1
     ========================================================= */

  const handleSubmit = (
    event
  ) => {
    event.preventDefault();

    setError("");


    const fullName =
      formData.fullName.trim();


    const email =
      formData.email
        .trim()
        .toLowerCase();


    const password =
      formData.password;


    const confirmPassword =
      formData.confirmPassword;


    if (
      !fullName ||
      !email ||
      !password ||
      !confirmPassword
    ) {
      setError(
        copy.missingFields
      );

      return;
    }


    if (
      !isValidDelimaEmail(
        email
      )
    ) {
      setError(
        copy.invalidEmail
      );

      return;
    }


    if (
      password.length < 8
    ) {
      setError(
        copy.passwordTooShort
      );

      return;
    }


    if (
      password !==
      confirmPassword
    ) {
      setError(
        copy.passwordMismatch
      );

      return;
    }


    if (!agreedToTerms) {
      setError(
        copy.termsRequired
      );

      return;
    }


    /*
      IMPORTANT:
      This is only a temporary registration draft.

      No database user is created here.
      Database registration still happens
      after school selection.
    */

    const registrationDraft = {
      fullName,
      email,
      password,

      preferredLanguage:
        language === "BM"
          ? "BM"
          : "EN",

      agreedToTerms: true,
    };


    sessionStorage.setItem(
      "resynqRegistrationDraft",
      JSON.stringify(
        registrationDraft
      )
    );


    navigate(
      "/school-selection",
      {
        state: {
          registrationDraft,
        },
      }
    );
  };


  /* =========================================================
     FEATURES
     ========================================================= */

  const features = [
    {
      key: "autosave",
      icon: autosaveIcon,
      title: copy.autoSave,
      description:
        copy.autoSaveDescription,
    },

    {
      key: "recover",
      icon: recoverIcon,
      title: copy.recover,
      description:
        copy.recoverDescription,
    },

    {
      key: "secure",
      icon: secureIcon,
      title: copy.secure,
      description:
        copy.secureDescription,
    },
  ];


  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <main className="register-page">

      {/* BACKGROUND */}

      <img
        src={registerBackground}
        alt=""
        className="register-background"
      />


      <div
        className="register-background-overlay"
        aria-hidden="true"
      />


      {/* =====================================================
          LEFT
          ===================================================== */}

      <section className="register-story">

        {/* BRAND */}

        <button
          type="button"
          className="register-brand"
          onClick={() =>
            navigate("/")
          }
        >

          <img
            src={resynqMark}
            alt=""
          />


          <div>

            <strong>
              RESYNQ
            </strong>


            <span>
              {copy.brandTagline}
            </span>

          </div>

        </button>


        {/* HERO */}

        <div className="register-hero">

          <h1>

            <span>
              {copy.heroTop}
            </span>


            <span className="register-hero-line">

              <strong>
                {copy.heroBrand}
              </strong>

              <span>
                {copy.heroEnd}
              </span>

            </span>

          </h1>


          <div className="register-heading-accent" />


          <p>
            {copy.heroDescription}
          </p>

        </div>


        {/* FEATURES */}

        <div className="register-features">

          {features.map(
            (feature) => (

              <article
                className="register-feature"
                key={feature.key}
              >

                <div className="register-feature-icon">

                  <img
                    src={feature.icon}
                    alt=""
                  />

                </div>


                <div className="register-feature-copy">

                  <h2>
                    {feature.title}
                  </h2>


                  <p>
                    {feature.description}
                  </p>

                </div>

              </article>

            )
          )}

        </div>

      </section>


      {/* =====================================================
          RIGHT
          ===================================================== */}

      <section className="register-right">

        {/* ONLY LANGUAGE CONTROL */}

        <div className="register-top-language">
          <LanguageToggle />
        </div>


        {/* CARD */}

        <div className="register-card">

          {/* LOGO */}

          <header className="register-card-brand">

            <img
              src={resynqMark}
              alt=""
            />


            <strong>
              RESYNQ
            </strong>


            <span>
              {copy.brandTagline}
            </span>

          </header>


          {/* STEPS */}

          <div className="register-steps">

            <div className="register-step active">

              <span className="register-step-number">
                1
              </span>


              <span className="register-step-text">
                {copy.createAccount}
              </span>

            </div>


            <div className="register-step-connector" />


            <div className="register-step">

              <span className="register-step-number">
                2
              </span>


              <span className="register-step-text">
                {copy.selectSchool}
              </span>

            </div>


            <div className="register-step-connector" />


            <div className="register-step">

              <span className="register-step-number">
                3
              </span>


              <span className="register-step-text">
                {copy.complete}
              </span>

            </div>

          </div>


          {/* TITLE */}

          <div className="register-card-heading">

            <h2>
              {copy.title}
            </h2>


            <p>
              {copy.subtitle}
            </p>

          </div>


          {/* ERROR */}

          {error && (

            <div
              className="register-error"
              role="alert"
            >

              <span>
                !
              </span>


              <p>
                {error}
              </p>

            </div>

          )}


          {/* FORM */}

          <form
            className="register-form"
            onSubmit={
              handleSubmit
            }
          >

            {/* FULL NAME */}

            <div className="register-field">

              <label htmlFor="fullName">

                {copy.fullName}

                <span>*</span>

              </label>


              <div className="register-input">

                <span className="register-input-icon">
                  <UserIcon />
                </span>


                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={
                    formData.fullName
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={
                    copy.fullNamePlaceholder
                  }
                  autoComplete="name"
                />

              </div>

            </div>


            {/* EMAIL */}

            <div className="register-field">

              <label htmlFor="email">

                {copy.email}

                <span>*</span>

              </label>


              <div className="register-input">

                <span className="register-input-icon">
                  <MailIcon />
                </span>


                <input
                  id="email"
                  name="email"
                  type="email"
                  value={
                    formData.email
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={
                    copy.emailPlaceholder
                  }
                  autoComplete="email"
                />

              </div>


              <small>
                {copy.emailHelper}
              </small>

            </div>


            {/* PASSWORD */}

            <div className="register-field">

              <label htmlFor="password">

                {copy.password}

                <span>*</span>

              </label>


              <div className="register-input">

                <span className="register-input-icon">
                  <LockIcon />
                </span>


                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={
                    formData.password
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={
                    copy.passwordPlaceholder
                  }
                  autoComplete="new-password"
                />


                <button
                  type="button"
                  className="register-password-button"
                  onClick={() =>
                    setShowPassword(
                      (current) =>
                        !current
                    )
                  }
                  aria-label={
                    showPassword
                      ? copy.hidePassword
                      : copy.showPassword
                  }
                >

                  <EyeIcon
                    visible={
                      showPassword
                    }
                  />

                </button>

              </div>

            </div>


            {/* CONFIRM */}

            <div className="register-field">

              <label htmlFor="confirmPassword">

                {copy.confirmPassword}

                <span>*</span>

              </label>


              <div className="register-input">

                <span className="register-input-icon">
                  <LockIcon />
                </span>


                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={
                    formData.confirmPassword
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={
                    copy.confirmPasswordPlaceholder
                  }
                  autoComplete="new-password"
                />


                <button
                  type="button"
                  className="register-password-button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (current) =>
                        !current
                    )
                  }
                  aria-label={
                    showConfirmPassword
                      ? copy.hidePassword
                      : copy.showPassword
                  }
                >

                  <EyeIcon
                    visible={
                      showConfirmPassword
                    }
                  />

                </button>

              </div>

            </div>


            {/* TERMS */}

            <label className="register-terms">

              <input
                type="checkbox"
                checked={
                  agreedToTerms
                }
                onChange={(
                  event
                ) =>
                  setAgreedToTerms(
                    event.target.checked
                  )
                }
              />


              <span className="register-checkbox">

                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>

              </span>


              <span className="register-terms-copy">

                {copy.termsStart}
                {" "}

                <button type="button">
                  {copy.terms}
                </button>

                {" "}
                {copy.and}
                {" "}

                <button type="button">
                  {copy.privacy}
                </button>.

              </span>

            </label>


            {/* CONTINUE */}

            <button
              type="submit"
              className="register-submit"
            >

              <span>
                {copy.continue}
              </span>


              <ArrowRightIcon />

            </button>

          </form>


          {/* SIGN IN */}

          <div className="register-signin">

            <span>
              {copy.existing}
            </span>


            <Link to="/login">
              {copy.signIn}
            </Link>

          </div>

        </div>

      </section>

    </main>
  );
}


export default Register;
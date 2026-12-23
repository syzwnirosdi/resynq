import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import LanguageToggle from "../components/LanguageToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

import resynqMark from "../assets/resynq-mark.png";
import loginBackground from "../assets/login-bg-premium.png";

import autoSaveIcon from "../assets/icon-autosave.png";
import restoreIcon from "../assets/icon-secure.png";
import recoverIcon from "../assets/icon-recover.png";

import bottomWave from "../assets/login-wave-bottom.png";

import "../styles/login.css";
import "../styles/login-role.css";
import AccessSelection from "./AccessSelection.jsx";


const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";

/* The choice is a navigation preference, NEVER a permission grant. */
function initialPortalChoice() {
  if (typeof window === "undefined") return null;
  const role = new URLSearchParams(window.location.search).get("role");
  return role === "admin" || role === "student" ? role : null;
}

async function verifyPortalRole({ token, loginUser, chosenRole }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/role`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    // Existing student sign-in stays usable while an administrator sets up the role endpoint.
    if (chosenRole === "student" &&
        String(loginUser?.role || "student").toLowerCase() === "student") {
      return { ...(loginUser || {}), role: "student" };
    }
    throw new Error("Cannot reach the account verification service. Check your RESYNQ backend.");
  }

  // Backwards compatibility for the original student flow only.
  if (response.status === 404 && chosenRole === "student" &&
      String(loginUser?.role || "student").toLowerCase() === "student") {
    return { ...(loginUser || {}), role: "student" };
  }

  if (response.status === 404) {
    throw new Error("Administrator verification isn't connected. Enable GET /api/auth/role on your server.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.user) {
    throw new Error(payload.message || `Role verification failed (${response.status}).`);
  }
  const actualRole = String(payload.user.role || "").trim().toLowerCase();
  if (actualRole !== chosenRole) {
    throw new Error(chosenRole === "admin"
      ? "This account is not registered as an Administrator. Choose Student instead."
      : "This account is registered as an Administrator. Choose Administrator instead.");
  }
  if (actualRole === "admin" &&
      payload.user.isVerified !== true && payload.user.is_verified !== true) {
    throw new Error("This administrator account has not been verified in RESYNQ.");
  }
  return payload.user;
}

async function verifyAdminApi(token) {
  const response = await fetch(`${API_BASE_URL}/api/admin/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message ||
      (response.status === 404
        ? "Admin API is not connected. Mount /api/admin in Express."
        : `Administrator access failed (${response.status}).`));
  }
}



function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


function StudentRoleIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 18 19-9 19 9-19 9-19-9Z" />
      <path d="M13 22v10c7 6 15 6 22 0V22" />
      <path d="M43 18v16" />
      <circle cx="43" cy="36" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function AdminRoleIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M24 4 39 10v13c0 11-7 17-15 21C16 40 9 34 9 23V10L24 4Z" />
      <rect x="18" y="20" width="12" height="11" rx="2" />
      <path d="M20 20v-4a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2.5"
      />

      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}


function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="5"
        y="10"
        width="14"
        height="11"
        rx="2.5"
      />

      <path d="M8 10V7a4 4 0 0 1 8 0v3" />

      <path d="M12 15v2" />
    </svg>
  );
}


function EyeIcon({ hidden = false }) {
  if (hidden) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m3 3 18 18" />

        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />

        <path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5.5 0 9 5 9 5a15.1 15.1 0 0 1-3.1 3.7" />

        <path d="M6.6 6.6C4.3 8 3 10 3 10s3.5 5 9 5c1.3 0 2.5-.3 3.5-.7" />
      </svg>
    );
  }


  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />

      <circle
        cx="12"
        cy="12"
        r="2.7"
      />
    </svg>
  );
}


function Login() {
  const navigate = useNavigate();

  const {
    language,
    setLanguage,
  } = useLanguage();


  const translations = {
    EN: {
      kicker:
        "BACKUP • RECOVER • CONTINUE",

      heroLineOne:
        "Welcome Back",

      heroLineTwo:
        "to",

      heroBrand:
        "RESYNQ",

      heroDescription:
        "Log in to continue your journey and keep your educational records protected.",

      autoSave:
        "Auto-Save",

      autoSaveDescription:
        "Save your progress automatically.",

      restore:
        "Restore",

      restoreDescription:
        "Restore your protected data.",

      recover:
        "Recover",

      recoverDescription:
        "Continue from where you left off.",

      cardKicker:
        "BACKUP • RECOVER • CONTINUE",

      cardTitle:
        "Welcome Back",

      cardDescription:
        "Log in to continue your journey with RESYNQ.",

      choosePortal: "Choose Your Portal",
      choosePortalHint: "Are you signing in as a Student or Administrator?",
      studentRole: "Student",
      studentRoleHint: "Reading records, backup and recovery",
      adminRole: "Administrator",
      adminRoleHint: "Manage participating schools and monitor backups",
      roleStudentTitle: "Student Sign In",
      roleAdminTitle: "Administrator Sign In",
      chooseDifferentRole: "Change portal",
      roleNotice: "Your permissions are checked against your RESYNQ account.",
      adminEmail: "Administrator Username",
      adminEmailPlaceholder: "Enter your username",
      adminAccountHint: "Administrator accounts are assigned by PPD Besut staff.",

      email:
        "DELIMa Email",

      emailPlaceholder:
        "name@moe-dl.edu.my",

      password:
        "Password",

      passwordPlaceholder:
        "Enter your password",

      remember:
        "Remember me",

      forgot:
        "Forgot password?",

      signIn:
        "Sign In",

      signingIn:
        "Signing In...",

      noAccount:
        "Don't have an account?",

      register:
        "Register here",

      showPassword:
        "Show password",

      hidePassword:
        "Hide password",

      invalidEmail:
        "Please use a valid DELIMa email ending with @moe-dl.edu.my.",

      missingFields:
        "Please enter your DELIMa email and password.",

      missingToken:
        "Login token was not received.",

      invalidCredentials:
        "Invalid DELIMa email or RESYNQ password.",
    },


    BM: {
      kicker:
        "SANDAR • PULIH • SAMBUNG",

      heroLineOne:
        "Selamat Kembali",

      heroLineTwo:
        "ke",

      heroBrand:
        "RESYNQ",

      heroDescription:
        "Log masuk untuk meneruskan perjalanan anda dan memastikan rekod pendidikan anda kekal dilindungi.",

      autoSave:
        "Auto-Simpan",

      autoSaveDescription:
        "Simpan kemajuan anda secara automatik.",

      restore:
        "Pulihkan",

      restoreDescription:
        "Pulihkan data yang telah dilindungi.",

      recover:
        "Sambung",

      recoverDescription:
        "Teruskan dari tempat anda berhenti.",

      cardKicker:
        "SANDAR • PULIH • SAMBUNG",

      cardTitle:
        "Selamat Kembali",

      cardDescription:
        "Log masuk untuk meneruskan perjalanan anda bersama RESYNQ.",

      choosePortal: "Pilih Portal Anda",
      choosePortalHint: "Anda ingin log masuk sebagai Pelajar atau Pentadbir?",
      studentRole: "Pelajar",
      studentRoleHint: "Rekod bacaan, sandaran dan pemulihan",
      adminRole: "Pentadbir",
      adminRoleHint: "Urus sekolah dan pantau rekod sandaran",
      roleStudentTitle: "Log Masuk Pelajar",
      roleAdminTitle: "Log Masuk Pentadbir",
      chooseDifferentRole: "Tukar portal",
      roleNotice: "Kebenaran akses disemak melalui akaun RESYNQ anda.",
      adminEmail: "Nama Pengguna Pentadbir",
      adminEmailPlaceholder: "Masukkan nama pengguna",
      adminAccountHint: "Akaun pentadbir ditetapkan oleh kakitangan PPD Besut.",

      email:
        "E-mel DELIMa",

      emailPlaceholder:
        "nama@moe-dl.edu.my",

      password:
        "Kata Laluan",

      passwordPlaceholder:
        "Masukkan kata laluan",

      remember:
        "Ingat saya",

      forgot:
        "Lupa kata laluan?",

      signIn:
        "Log Masuk",

      signingIn:
        "Sedang Log Masuk...",

      noAccount:
        "Belum mempunyai akaun?",

      register:
        "Daftar di sini",

      showPassword:
        "Tunjukkan kata laluan",

      hidePassword:
        "Sembunyikan kata laluan",

      invalidEmail:
        "Sila gunakan e-mel DELIMa yang sah dan berakhir dengan @moe-dl.edu.my.",

      missingFields:
        "Sila masukkan e-mel DELIMa dan kata laluan.",

      missingToken:
        "Token log masuk tidak diterima.",

      invalidCredentials:
        "E-mel DELIMa atau kata laluan RESYNQ tidak sah.",
    },
  };


  const copy =
    translations[
      language === "BM"
        ? "BM"
        : "EN"
    ];

  const [selectedRole, setSelectedRole] = useState(initialPortalChoice);
  const isAdmin = selectedRole === "admin";
  const chooseRole = (role) => {
    if (role !== "student" && role !== "admin") return;
    setSelectedRole(role);
    setFormData({ email: "", username: "", password: "" });
    setError("");
  };



  const [
    formData,
    setFormData,
  ] = useState({
    email: "",
    username: "",
    password: "",
  });


  const [
    rememberMe,
    setRememberMe,
  ] = useState(false);


  const [
    showPassword,
    setShowPassword,
  ] = useState(false);


  const [
    loading,
    setLoading,
  ] = useState(false);


  const [
    error,
    setError,
  ] = useState("");


  const handleChange = (event) => {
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


  const isValidDelimaEmail = (
    email
  ) => {
    const pattern =
      /^[a-zA-Z0-9._%+-]+@moe-dl\.edu\.my$/i;


    return pattern.test(
      email.trim()
    );
  };


  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!selectedRole) {
      setError(language === "BM" ? "Pilih Pelajar atau Pentadbir dahulu." : "Choose Student or Administrator first.");
      return;
    }

    const email = formData.email.trim().toLowerCase();
    const username = formData.username.trim().toLowerCase();
    const password = formData.password;
    const identifier = isAdmin ? username : email;
    if (!identifier || !password) {
      setError(isAdmin ? (language === "BM" ? "Masukkan nama pengguna dan kata laluan pentadbir." : "Enter administrator username and password.") : copy.missingFields);
      return;
    }
    if (!isAdmin && !isValidDelimaEmail(email)) {
      setError(copy.invalidEmail);
      return;
    }
    if (isAdmin && !/^[a-z0-9_-]{4,40}$/.test(username)) {
      setError(language === "BM" ? "Nama pengguna pentadbir tidak sah." : "Invalid administrator username.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isAdmin ? { portal: "admin", username, password } : { portal: "student", email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.message || copy.invalidCredentials);
      }
      if (!data.token) throw new Error(copy.missingToken);

      // Verify the REAL database role, not the button the visitor clicked.
      const verifiedAccount = await verifyPortalRole({
        token: data.token,
        loginUser: data.user,
        chosenRole: selectedRole,
      });
      if (selectedRole === "admin") await verifyAdminApi(data.token);

      // Persist tokens only AFTER account/role verification. Old sessions are cleared.
      for (const storage of [localStorage, sessionStorage]) {
        storage.removeItem("resynqToken");
        storage.removeItem("token");
      }
      const authStorage = rememberMe ? localStorage : sessionStorage;
      authStorage.setItem("resynqToken", data.token);
      authStorage.setItem("token", data.token);
      if (!isAdmin) localStorage.setItem("resynqUserEmail", email);
      else localStorage.removeItem("resynqUserEmail");

      const account = {
        ...(data.user || {}),
        ...(verifiedAccount || {}),
        email: isAdmin ? null : email,
        username: isAdmin ? username : null,
        role: verifiedAccount.role,
      };
      localStorage.setItem("resynqUser", JSON.stringify(account));

      const preferredLanguage = data.user?.preferred_language || data.user?.preferredLanguage;
      if (preferredLanguage === "BM" || preferredLanguage === "EN") {
        setLanguage(preferredLanguage);
      }

      if (selectedRole === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      // Original Student School Selection / Onboarding behavior is preserved.
      const onboardingCompleted =
        data.user?.onboarding_completed ??
        data.user?.onboardingCompleted ??
        Boolean(
          data.user?.school_id ||
          data.user?.schoolId ||
          data.user?.school?.id ||
          data.user?.school?.code
        );

      navigate(onboardingCompleted === true ? "/dashboard" : "/school-selection", {
        replace: true,
      });
    } catch (loginError) {
      console.error("RESYNQ sign-in failed:", loginError);
      setError(loginError.message || copy.invalidCredentials);
    } finally {
      setLoading(false);
    }
  };


  const features = [
    {
      id: "autosave",
      icon: autoSaveIcon,
      title: copy.autoSave,
      description:
        copy.autoSaveDescription,
    },

    {
      id: "restore",
      icon: restoreIcon,
      title: copy.restore,
      description:
        copy.restoreDescription,
    },

    {
      id: "recover",
      icon: recoverIcon,
      title: copy.recover,
      description:
        copy.recoverDescription,
    },
  ];


  // The existing /login route now opens directly into the illustrated
  // role-selection page. No App.jsx route replacement is required here.
  if (!selectedRole) {
    return <AccessSelection language={language} onSelect={chooseRole} />;
  }

  return (
    <main className="login-page">

      {/* BACKGROUND */}

      <img
        src={loginBackground}
        alt=""
        className="login-background"
      />


      <div
        className="login-background-overlay"
        aria-hidden="true"
      />


      {/* BOTTOM DECORATION ONLY */}

      <img
        src={bottomWave}
        alt=""
        className="login-bottom-wave"
      />


      {/* =====================================================
          LEFT STORY
          ===================================================== */}

      <section className="login-story">

        <button
          type="button"
          className="login-brand"
          onClick={() =>
            navigate("/")
          }
        >

          <img
            src={resynqMark}
            alt=""
          />


          <span>
            RESYNQ
          </span>


          <i />

        </button>


        <div className="login-story-content">

          <p className="login-kicker">
            {copy.kicker}
          </p>


          <h1>

            <span>
              {copy.heroLineOne}
            </span>


            <span className="login-title-second">

              {copy.heroLineTwo}

              <strong>
                {copy.heroBrand}
              </strong>

            </span>

          </h1>


          <p className="login-story-description">
            {copy.heroDescription}
          </p>


          <span className="login-gold-line" />

        </div>


        <div className="login-features">

          {features.map(
            (
              feature,
              index
            ) => (

              <article
                className="login-feature"
                key={feature.id}
              >

                <div className="login-feature-icon">

                  <img
                    src={feature.icon}
                    alt=""
                  />

                </div>


                <h2>
                  {feature.title}
                </h2>


                <p>
                  {
                    feature.description
                  }
                </p>


                {index <
                  features.length -
                    1 && (

                  <span className="login-feature-separator" />

                )}

              </article>

            )
          )}

        </div>

      </section>


      {/* =====================================================
          RIGHT SIDE
          ===================================================== */}

      <section className="login-right">

        <div className="login-language">
          <LanguageToggle />
        </div>


        <div className="login-card">

          {/* BRAND */}

          <div className="login-card-brand">

            <img
              src={resynqMark}
              alt=""
            />


            <span>
              RESYNQ
            </span>


            <small>
              {copy.cardKicker}
            </small>

          </div>


          {/* TITLE */}

          <header className="login-card-header">

            <h2>
              {!selectedRole ? copy.choosePortal : isAdmin ? copy.roleAdminTitle : copy.roleStudentTitle}
            </h2>


            <p>
              {!selectedRole ? copy.choosePortalHint : copy.cardDescription}
            </p>

          </header>


          {/* Selected role; return to access screen without changing the route. */}
          <div className="resynq-selected-portal">
            <span>{isAdmin ? <AdminRoleIcon /> : <StudentRoleIcon />}</span>
            <strong>{isAdmin ? copy.adminRole : copy.studentRole}</strong>
            <button type="button" disabled={loading}
              onClick={() => { setSelectedRole(null); setError(""); setFormData({ email: "", username: "", password: "" }); }}>
              {copy.chooseDifferentRole}
            </button>
          </div>

          {/* ERROR */}

          {error && (

            <div
              className="login-error"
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


          {/* FORM: shown only after the user chooses a role. */}

          {selectedRole && <form
            className="login-form"
            onSubmit={
              handleSubmit
            }
          >

            {/* EMAIL */}

            <div className="login-input">

              <span className="login-input-icon">
                <MailIcon />
              </span>


              <div className="login-input-content">

                <label htmlFor="email">
                  {isAdmin ? copy.adminEmail : copy.email}
                </label>


                <input
                  id="email"
                  name={isAdmin ? "username" : "email"}
                  type={isAdmin ? "text" : "email"}
                  value={isAdmin ? formData.username : formData.email}
                  onChange={handleChange}
                  placeholder={isAdmin ? copy.adminEmailPlaceholder : copy.emailPlaceholder}
                  autoComplete={isAdmin ? "username" : "email"}
                  disabled={
                    loading
                  }
                />

              </div>

            </div>


            {/* PASSWORD */}

            <div className="login-input">

              <span className="login-input-icon">
                <LockIcon />
              </span>


              <div className="login-input-content">

                <label htmlFor="password">
                  {copy.password}
                </label>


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
                  autoComplete="current-password"
                  disabled={
                    loading
                  }
                />

              </div>


              <button
                type="button"
                className="login-eye"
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
                  hidden={
                    showPassword
                  }
                />
              </button>

            </div>


            {/* OPTIONS */}

            <div className="login-options">

              <label className="login-remember">

                <input
                  type="checkbox"
                  checked={
                    rememberMe
                  }
                  onChange={(
                    event
                  ) =>
                    setRememberMe(
                      event.target.checked
                    )
                  }
                />


                <span className="login-checkbox">

                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>

                </span>


                <span>
                  {copy.remember}
                </span>

              </label>


              <button
                type="button"
                className="login-forgot"
              >
                {copy.forgot}
              </button>

            </div>


            {/* BUTTON */}

            <button
              type="submit"
              className="login-submit"
              disabled={
                loading
              }
            >

              <span>
                {
                  loading
                    ? copy.signingIn
                    : copy.signIn
                }
              </span>


              {!loading && (
                <ArrowIcon />
              )}

            </button>


            {/* REGISTER */}

            {isAdmin ? (
              <p className="login-register">{copy.adminAccountHint}</p>
            ) : (
              <p className="login-register">
                <span>{copy.noAccount}</span>
                <Link to="/register">{copy.register}</Link>
              </p>
            )}

          </form>}

        </div>

      </section>

    </main>
  );
}


export default Login;
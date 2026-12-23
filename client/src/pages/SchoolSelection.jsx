import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import LanguageToggle from "../components/LanguageToggle.jsx";
import StepIndicator from "../components/StepIndicator.jsx";

import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import schoolBackground from "../assets/login-bg-premium.png";
import resynqMark from "../assets/resynq-mark.png";

import schoolGoldIcon from "../assets/icons/school-gold.png";
import recoverIcon from "../assets/icons/recover.png";
import secureIcon from "../assets/icons/secure-identity.png";

import "../styles/onboarding.css";
import "../styles/school-selection.css";
import "../styles/reference-onboarding.css";
import "../styles/school-selection-light.css";


const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";


const ACRONYMS = new Set([
  "SK",
  "SMK",
  "SMKA",
  "SMA",
  "SJK(C)",
  "SJK(T)",
  "KV",
  "MRSM",
  "KPM",
  "FELDA",
  "PPD",
]);


function formatSchoolName(value = "") {
  return String(value)
    .trim()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();

      if (ACRONYMS.has(upper)) {
        return upper;
      }

      if (/^[A-Z]\.$/.test(upper)) {
        return upper;
      }

      return (
        word.charAt(0).toUpperCase() +
        word.slice(1).toLowerCase()
      );
    })
    .join(" ");
}


function normalizeSchool(row) {
  return {
    id:
      row.id ??
      row.school_id ??
      row.school_code ??
      row.schoolCode,

    schoolCode:
      row.school_code ??
      row.schoolCode ??
      row.code ??
      "",

    schoolName:
      row.school_name ??
      row.schoolName ??
      row.name ??
      "",

    district:
      row.district ??
      "Besut",
  };
}


function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}


function ArrowLeftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}


function ArrowRightIcon() {
  return (
    <svg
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


function SchoolSelection() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    language,
  } = useLanguage();


  const copy =
    language === "BM"
      ? {
          kicker:
            "PULIH • SAMBUNG • RESYNQ",

          heroLine1:
            "Sekolah anda.",

          heroLine2:
            "Perjalanan pembelajaran anda.",

          heroDescription:
            "Cari sekolah anda di bawah PPD Besut untuk menghubungkan akaun RESYNQ dengan identiti pendidikan yang betul.",

          official:
            "Senarai Sekolah Rasmi",

          officialDescription:
            "Cari sekolah yang disokong di bawah PPD Besut.",

          verified:
            "Sekolah Disahkan",

          verifiedDescription:
            "Hubungkan akaun anda dengan sekolah yang betul.",

          journey:
            "Satu Identiti Pembelajaran",

          journeyDescription:
            "Pastikan rekod RESYNQ anda tersusun di bawah satu identiti.",

          title:
            "Pilih Sekolah Anda",

          subtitleStart:
            "Cari sekolah anda di bawah",

          subtitleEnd:
            "untuk meneruskan pendaftaran RESYNQ.",

          searchPlaceholder:
            "Taip nama sekolah atau kod sekolah...",

          loading:
            "Memuatkan senarai sekolah...",

          emptyTitle:
            "Tiada sekolah ditemui.",

          emptySearch:
            "Cuba nama sekolah atau kod sekolah yang lain.",

          emptyDatabase:
            "Tiada rekod sekolah diterima daripada pangkalan data RESYNQ.",

          loadError:
            "Senarai sekolah tidak dapat dimuatkan.",

          retry:
            "Cuba Lagi",

          back:
            "Kembali",

          continue:
            "Teruskan",

          creating:
            "Mencipta Akaun...",

          selectFirst:
            "Sila pilih sekolah anda terlebih dahulu.",

          missingDraft:
            "Maklumat pendaftaran anda tidak ditemui. Sila kembali ke halaman daftar dan isi semula maklumat akaun.",

          createFailed:
            "Akaun RESYNQ tidak dapat dicipta.",
        }
      : {
          kicker:
            "RECOVER • RESUME • RESYNQ",

          heroLine1:
            "Your school.",

          heroLine2:
            "Your learning journey.",

          heroDescription:
            "Find your school under PPD Besut to connect your RESYNQ account with the correct educational identity.",

          official:
            "Official School List",

          officialDescription:
            "Browse supported schools under PPD Besut.",

          verified:
            "Verified School",

          verifiedDescription:
            "Connect your account to the correct school.",

          journey:
            "One Learning Journey",

          journeyDescription:
            "Keep your RESYNQ records organised under one identity.",

          title:
            "Select Your School",

          subtitleStart:
            "Search for your school under",

          subtitleEnd:
            "to continue your RESYNQ registration.",

          searchPlaceholder:
            "Type school name or school code...",

          loading:
            "Loading school list...",

          emptyTitle:
            "No school found.",

          emptySearch:
            "Try searching using another school name or school code.",

          emptyDatabase:
            "No school records were returned by the RESYNQ database.",

          loadError:
            "Unable to load the school list.",

          retry:
            "Try Again",

          back:
            "Back",

          continue:
            "Continue",

          creating:
            "Creating Account...",

          selectFirst:
            "Please select your school first.",

          missingDraft:
            "Your registration details could not be found. Please return to Register and enter your account details again.",

          createFailed:
            "Unable to create your RESYNQ account.",
        };


  const registrationDraft =
    useMemo(() => {
      if (
        location.state?.registrationDraft
      ) {
        return (
          location.state.registrationDraft
        );
      }

      try {
        const saved =
          sessionStorage.getItem(
            "resynqRegistrationDraft"
          );

        return saved
          ? JSON.parse(saved)
          : null;
      } catch {
        return null;
      }
    }, [location.state]);


  const [
    schools,
    setSchools,
  ] = useState([]);


  const [
    search,
    setSearch,
  ] = useState("");


  const [
    selectedCode,
    setSelectedCode,
  ] = useState("");


  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    loadError,
    setLoadError,
  ] = useState("");


  const [
    submitError,
    setSubmitError,
  ] = useState("");


  const [
    submitting,
    setSubmitting,
  ] = useState(false);


  const loadSchools =
    async () => {
      setLoading(true);
      setLoadError("");

      try {
        const response =
          await fetch(
            `${API_BASE_URL}/api/schools`,
            {
              method: "GET",
              headers: {
                Accept:
                  "application/json",
              },
            }
          );

        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status}`
          );
        }

        const data =
          await response.json();

        const rows =
          Array.isArray(data)
            ? data
            : Array.isArray(data.schools)
              ? data.schools
              : Array.isArray(data.data)
                ? data.data
                : [];

        const normalized =
          rows
            .filter(
              (row) =>
                row?.active_status !== false &&
                row?.isActive !== false
            )
            .map(normalizeSchool)
            .filter(
              (school) =>
                school.schoolCode &&
                school.schoolName
            )
            .sort(
              (a, b) =>
                a.schoolName.localeCompare(
                  b.schoolName,
                  "en",
                  {
                    sensitivity: "base",
                  }
                )
            );

        setSchools(normalized);
      } catch (error) {
        console.error(
          "RESYNQ school loading failed:",
          error
        );

        setSchools([]);
        setLoadError(
          copy.loadError
        );
      } finally {
        setLoading(false);
      }
    };


  useEffect(() => {
    loadSchools();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const filteredSchools =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();

      if (!query) {
        return schools;
      }

      return schools.filter(
        (school) =>
          school.schoolName
            .toLowerCase()
            .includes(query) ||
          school.schoolCode
            .toLowerCase()
            .includes(query) ||
          school.district
            .toLowerCase()
            .includes(query)
      );
    }, [schools, search]);


  const selectedSchool =
    useMemo(
      () =>
        schools.find(
          (school) =>
            school.schoolCode ===
            selectedCode
        ) || null,
      [
        schools,
        selectedCode,
      ]
    );


  const handleSelect =
    (school) => {
      setSelectedCode(
        school.schoolCode
      );

      setSubmitError("");
    };


  const handleBack = () => {
    navigate(
      "/register",
      {
        state: {
          registrationDraft,
        },
      }
    );
  };


  const handleContinue =
    async () => {
      setSubmitError("");

      if (!selectedSchool) {
        setSubmitError(
          copy.selectFirst
        );

        return;
      }

      if (!registrationDraft) {
        setSubmitError(
          copy.missingDraft
        );

        return;
      }

      try {
        setSubmitting(true);

        const preferredLanguage =
          registrationDraft.preferredLanguage ||
          language;

        const payload = {
          fullName:
            registrationDraft.fullName,

          full_name:
            registrationDraft.fullName,

          name:
            registrationDraft.fullName,

          email:
            registrationDraft.email,

          password:
            registrationDraft.password,

          preferredLanguage,

          preferred_language:
            preferredLanguage,

          schoolId:
            selectedSchool.id,

          school_id:
            selectedSchool.id,

          schoolCode:
            selectedSchool.schoolCode,

          school_code:
            selectedSchool.schoolCode,

          schoolName:
            selectedSchool.schoolName,

          school_name:
            selectedSchool.schoolName,

          district:
            selectedSchool.district,
        };


        console.log(
          "RESYNQ registration request:",
          {
            ...payload,
            password: "[hidden]",
          }
        );


        const response =
          await fetch(
            `${API_BASE_URL}/api/auth/register`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",

                Accept:
                  "application/json",
              },

              body:
                JSON.stringify(
                  payload
                ),
            }
          );
        const rawResponse =
          await response.text();


        let data = {};

        if (rawResponse) {
          try {
            data =
              JSON.parse(
                rawResponse
              );
          } catch {
            data = {
              message:
                rawResponse,
            };
          }
        }


        console.log(
          "RESYNQ registration response:",
          {
            status:
              response.status,

            ok:
              response.ok,

            data,
          }
        );


        if (
          !response.ok ||
          data.success === false
        ) {
          const backendMessage =
            data.message ||
            data.error ||
            data.detail ||
            data.errors?.[0]?.message ||
            data.errors?.[0] ||
            (
              response.status === 409
                ? "This DELIMa email is already registered."
                : ""
            ) ||
            `Unable to create your RESYNQ account. Server returned ${response.status}.`;

          throw new Error(
            backendMessage
          );
        }


        const token =
          data.token ||
          data.accessToken ||
          data.data?.token ||
          "";


        const user =
          data.user ||
          data.data?.user ||
          null;


        if (token) {
          localStorage.setItem(
            "token",
            token
          );

          localStorage.setItem(
            "resynqToken",
            token
          );
        }


        localStorage.setItem(
          "resynqUserEmail",
          registrationDraft.email
        );


        localStorage.setItem(
          "resynqPreferredLanguage",
          preferredLanguage
        );


        localStorage.setItem(
          "resynqSelectedSchool",
          JSON.stringify(
            selectedSchool
          )
        );


        if (user) {
          localStorage.setItem(
            "resynqUser",
            JSON.stringify(
              user
            )
          );
        }


        sessionStorage.removeItem(
          "resynqRegistrationDraft"
        );


        navigate(
          "/onboarding-complete",
          {
            replace: true,

            state: {
              user,

              school:
                selectedSchool,
            },
          }
        );

      } catch (error) {
        console.error(
          "RESYNQ account creation failed:",
          error
        );

        setSubmitError(
          error.message ||
          copy.createFailed
        );
      } finally {
        setSubmitting(false);
      }
    };


  return (
    <main className="school2-page">

      {/* BACKGROUND */}

      <div
        className="school2-background"
        style={{
          backgroundImage:
            `url(${schoolBackground})`,
        }}
      />

      <div className="school2-overlay" />
      <div className="school2-vignette" />


      {/* LEFT */}

      <section className="school2-story">

        <button
          type="button"
          className="school2-brand"
          onClick={() =>
            navigate("/")
          }
          aria-label="RESYNQ home"
        >
          <img
            src={resynqMark}
            alt=""
            className="school2-brand-mark"
            draggable="false"
          />

          <span className="school2-brand-name">
            RESYNQ
          </span>
        </button>


        <div className="school2-story-copy">

          <p className="school2-kicker">
            {copy.kicker}
          </p>


          <h1>
            <span>
              {copy.heroLine1}
            </span>

            <strong>
              {copy.heroLine2}
            </strong>
          </h1>


          <p className="school2-description">
            {
              copy.heroDescription
            }
          </p>

        </div>


        <div className="school2-feature-strip">

          <article className="school2-feature">

            <div className="school2-feature-icon">
              <img
                src={schoolGoldIcon}
                alt=""
              />
            </div>

            <div>
              <strong>
                {copy.official}
              </strong>

              <p>
                {
                  copy.officialDescription
                }
              </p>
            </div>

          </article>


          <div className="school2-feature-separator" />


          <article className="school2-feature">

            <div className="school2-feature-icon">
              <img
                src={secureIcon}
                alt=""
              />
            </div>

            <div>
              <strong>
                {copy.verified}
              </strong>

              <p>
                {
                  copy.verifiedDescription
                }
              </p>
            </div>

          </article>


          <div className="school2-feature-separator" />


          <article className="school2-feature">

            <div className="school2-feature-icon">
              <img
                src={recoverIcon}
                alt=""
              />
            </div>

            <div>
              <strong>
                {copy.journey}
              </strong>

              <p>
                {
                  copy.journeyDescription
                }
              </p>
            </div>

          </article>

        </div>


        <footer className="school2-footer">
          <span />

          <p>
            RESYNQ · PPD BESUT
          </p>
        </footer>

      </section>


      {/* RIGHT */}

      <section className="school2-main">

        <button
          type="button"
          className="school2-top-back"
          onClick={
            handleBack
          }
          aria-label={
            copy.back
          }
        >
          <ArrowLeftIcon />
        </button>


        <div className="school2-language">
          <LanguageToggle />
        </div>


        <div className="school2-panel">

          <div className="school2-panel-inner">

            <div className="school2-stepper">
              <StepIndicator
                currentStep={2}
                language={language}
              />
            </div>


            <div className="school2-divider" />


            <header className="school2-header">

              <h2>
                {copy.title}
              </h2>

              <p>
                {
                  copy.subtitleStart
                }{" "}

                <strong>
                  PPD Besut
                </strong>{" "}

                {
                  copy.subtitleEnd
                }
              </p>

            </header>


            <div className="school2-search">

              <span className="school2-search-icon">
                <SearchIcon />
              </span>

              <input
                type="text"
                value={search}
                onChange={(
                  event
                ) => {
                  setSearch(
                    event.target.value
                  );

                  setSubmitError("");
                }}
                placeholder={
                  copy.searchPlaceholder
                }
                autoComplete="off"
              />

              {search && (
                <button
                  type="button"
                  className="school2-search-clear"
                  onClick={() =>
                    setSearch("")
                  }
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}

            </div>


            {submitError && (
              <div
                className="school2-error"
                role="alert"
              >
                {submitError}
              </div>
            )}


            <div className="school2-list">

              {loading && (
                <div className="school2-state">

                  <div className="school2-loader" />

                  <strong>
                    {copy.loading}
                  </strong>

                </div>
              )}


              {!loading &&
                loadError && (
                  <div className="school2-state">

                    <img
                      src={schoolGoldIcon}
                      alt=""
                    />

                    <strong>
                      {loadError}
                    </strong>

                    <button
                      type="button"
                      className="school2-retry"
                      onClick={
                        loadSchools
                      }
                    >
                      {copy.retry}
                    </button>

                  </div>
                )}


              {!loading &&
                !loadError &&
                filteredSchools.length ===
                  0 && (
                  <div className="school2-state">

                    <img
                      src={schoolGoldIcon}
                      alt=""
                    />

                    <strong>
                      {
                        copy.emptyTitle
                      }
                    </strong>

                    <p>
                      {schools.length ===
                      0
                        ? copy.emptyDatabase
                        : copy.emptySearch}
                    </p>

                  </div>
                )}


              {!loading &&
                !loadError &&
                filteredSchools.map(
                  (school) => {
                    const selected =
                      selectedCode ===
                      school.schoolCode;

                    return (
                      <button
                        key={
                          school.id ||
                          school.schoolCode
                        }
                        type="button"
                        className={
                          `school2-card${
                            selected
                              ? " is-selected"
                              : ""
                          }`
                        }
                        onClick={() =>
                          handleSelect(
                            school
                          )
                        }
                      >

                        <span className="school2-radio">
                          <span />
                        </span>


                        <span className="school2-card-icon">
                          <img
                            src={schoolGoldIcon}
                            alt=""
                          />
                        </span>


                        <span className="school2-card-copy">

                          <strong>
                            {
                              formatSchoolName(
                                school.schoolName
                              )
                            }
                          </strong>


                          <span className="school2-card-meta">

                            <span>
                              {
                                school.schoolCode
                              }
                            </span>

                            <i />

                            <span>
                              PPD Besut
                            </span>

                          </span>

                        </span>


                        <span className="school2-card-arrow">
                          <ArrowRightIcon />
                        </span>

                      </button>
                    );
                  }
                )}

            </div>


            <div className="school2-actions">

              <button
                type="button"
                className="school2-secondary"
                onClick={
                  handleBack
                }
                disabled={
                  submitting
                }
              >
                <ArrowLeftIcon />

                <span>
                  {copy.back}
                </span>
              </button>


              <button
                type="button"
                className="school2-primary"
                disabled={
                  !selectedSchool ||
                  submitting
                }
                onClick={
                  handleContinue
                }
              >
                <span>
                  {submitting
                    ? copy.creating
                    : copy.continue}
                </span>

                {!submitting && (
                  <ArrowRightIcon />
                )}
              </button>

            </div>

          </div>

        </div>

      </section>

    </main>
  );
}


export default SchoolSelection;

import {
  useMemo,
  useState,
} from "react";


/* =========================================================
   COMPONENTS
   ========================================================= */

import AppSidebar
  from "../components/AppSidebar.jsx";

import LanguageSwitcher
  from "../components/LanguageSwitcher.jsx";

import ResynqSelect
  from "../components/ResynqSelect.jsx";

import AIReadingAssistantModal from "../components/AIReadingAssistantModal.jsx";



/* =========================================================
   LANGUAGE
   ========================================================= */

import {
  useLanguage,
} from "../context/LanguageContext.jsx";


/* =========================================================
   DASHBOARD ASSETS
   ========================================================= */

import searchIcon
  from "../assets/dashboard-icons/dashboard-search.png";


/* =========================================================
   GOLD BACKUP ICONS
   ========================================================= */

import linkGoldIcon
  from "../assets/backup-icons/backup-link.png";

import publisherGoldIcon
  from "../assets/backup-icons/backup-publisher.png";

import summaryGoldIcon
  from "../assets/backup-icons/backup-summary.png";

import isbnGoldIcon
  from "../assets/backup-icons/backup-isbn.png";

import authorGoldIcon
  from "../assets/backup-icons/backup-author.png";

import bookGoldIcon
  from "../assets/backup-icons/backup-book.png";

import calendarGoldIcon
  from "../assets/backup-icons/backup-calendar.png";

import languageGoldIcon
  from "../assets/backup-icons/backup-language.png";

import documentGoldIcon
  from "../assets/backup-icons/backup-document.png";

import databaseGoldIcon
  from "../assets/backup-icons/backup-database.png";


/* =========================================================
   STYLES
   ========================================================= */

import "../styles/dashboard.css";
import "../styles/backup.css";


/* =========================================================
   API
   ========================================================= */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";


/* =========================================================
   STORAGE
   ========================================================= */

function safeParseJSON(
  value
) {
  if (!value) {
    return null;
  }


  try {
    return JSON.parse(
      value
    );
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

function getCurrentUser() {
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

      : storedUser.school?.name ||
        storedUser.school?.school_name ||
        "";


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


function getInitials(
  fullName
) {
  const parts =
    String(
      fullName || ""
    )
      .trim()
      .split(/\s+/)
      .filter(Boolean);


  if (!parts.length) {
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


/* =========================================================
   SMALL UI ICONS
   ========================================================= */

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}


function ChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}


function ArrowRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


/* =========================================================
   GOLD ICON
   ========================================================= */

function GoldIcon({
  src,
  alt = "",
  className = "",
}) {
  return (
    <img
      src={
        src
      }
      alt={
        alt
      }
      draggable="false"
      className={[
        "backup-gold-icon",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}


/* =========================================================
   FORM DEFAULT
   ========================================================= */

function getInitialForm() {
  return {
    category:
      "",

    materialType:
      "",

    language:
      "",

    publicationYear:
      "",

    title:
      "",

    author:
      "",

    isbn:
      "",

    pageCount:
      "",

    publisher:
      "",

    websiteUrl:
      "",

    summary:
      "",

    lesson:
      "",
  };
}


/* =========================================================
   BACKUP
   ========================================================= */

function Backup() {
  const {
    language,
  } =
    useLanguage();


  const [
    user,
  ] =
    useState(
      () =>
        getCurrentUser()
    );


  const [
    form,
    setForm,
  ] =
    useState(
      () =>
        getInitialForm()
    );


  const [
    searchQuery,
    setSearchQuery,
  ] =
    useState("");


  const [
    saving,
    setSaving,
  ] =
    useState(false);


  const [
    successMessage,
    setSuccessMessage,
  ] =
    useState("");


  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState("");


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


  /* =======================================================
     OPTIONS
     ======================================================= */

  const categoryOptions =
    useMemo(
      () => [
        {
          value:
            "Fiction",

          label:
            language === "BM"
              ? "Fiksyen"
              : "Fiction",

          icon:
            <GoldIcon
              src={
                bookGoldIcon
              }
            />,
        },

        {
          value:
            "Non-Fiction",

          label:
            language === "BM"
              ? "Bukan Fiksyen"
              : "Non-Fiction",

          icon:
            <GoldIcon
              src={
                summaryGoldIcon
              }
            />,
        },
      ],
      [
        language,
      ]
    );


  const materialOptions =
    useMemo(
      () => [
        {
          value:
            "Buku Fizikal",

          label:
            language === "BM"
              ? "Buku Fizikal"
              : "Physical Book",

          icon:
            <GoldIcon
              src={
                bookGoldIcon
              }
            />,
        },

        {
          value:
            "E-Buku",

          label:
            language === "BM"
              ? "E-Buku"
              : "E-Book",

          icon:
            <GoldIcon
              src={
                documentGoldIcon
              }
            />,
        },
      ],
      [
        language,
      ]
    );


  const languageOptions =
    useMemo(
      () => [
        {
          value:
            "Bahasa Melayu",

          label:
            "Bahasa Melayu",

          icon:
            <GoldIcon
              src={
                languageGoldIcon
              }
            />,
        },

        {
          value:
            "English",

          label:
            "English",

          icon:
            <GoldIcon
              src={
                languageGoldIcon
              }
            />,
        },
      ],
      []
    );


  /* =======================================================
     UPDATE FIELD
     ======================================================= */

  const updateField =
    (
      field,
      value
    ) => {

      setForm(
        (
          current
        ) => ({
          ...current,

          [field]:
            value,
        })
      );


      setSuccessMessage("");
      setErrorMessage("");
    };


  /* =======================================================
     VALIDATION
     ======================================================= */

  const validateForm = (mode = "backup") => {
    const isBM = language === "BM";
    const title = String(form.title ?? "").trim();
    const author = String(form.author ?? "").trim();
    const year = String(form.publicationYear ?? "").trim();
    const pages = String(form.pageCount ?? "").trim();

    // Drafts are intentionally allowed to contain incomplete reading records.
    // Book identity is still required to associate/recover the correct entry.
    if (!title || !author) {
      return isBM
        ? "Sila masukkan tajuk dan pengarang sebelum menyimpan."
        : "Please enter the title and author before saving.";
    }

    // Optional values are validated even for drafts when they are provided.
    if (year && !/^\d{4}$/.test(year)) {
      return isBM
        ? "Tahun penerbitan mesti mempunyai 4 digit."
        : "Publication year must contain 4 digits.";
    }

    if (pages && (!/^\d+$/.test(pages) || Number(pages) <= 0)) {
      return isBM
        ? "Bilangan halaman mestilah nombor bulat melebihi sifar."
        : "Page count must be a positive whole number.";
    }

    if (mode === "draft") return "";

    // A complete RESYNQ backup must be ready for the full AINS form.
    if (
      !form.category || !form.materialType || !form.language ||
      !String(form.summary ?? "").trim() ||
      !String(form.lesson ?? "").trim()
    ) {
      return isBM
        ? "Sila lengkapkan kategori, jenis bahan, bahasa, rumusan dan pengajaran."
        : "Complete category, material type, language, summary and lesson.";
    }

    if (!year) {
      return isBM
        ? "Sila masukkan tahun penerbitan sebelum Simpan Rekod Sandaran."
        : "Publication year is required before Save Backup Record.";
    }

    if (!pages) {
      return isBM
        ? "Sila masukkan bilangan halaman sebelum Simpan Rekod Sandaran."
        : "Page count is required before Save Backup Record.";
    }

    // Publisher is required for the RESYNQ complete-book workflow.
    if (!String(form.publisher ?? "").trim()) {
      return isBM
        ? "Sila masukkan nama penerbit sebelum Simpan Rekod Sandaran."
        : "Publisher is required before Save Backup Record.";
    }

    return "";
  };

  /* =======================================================
     SAVE
     ======================================================= */

  const saveRecord =
    async (
      mode
    ) => {

      setSuccessMessage("");
      setErrorMessage("");


      const validation =
        validateForm(mode);


      if (
        validation
      ) {
        setErrorMessage(
          validation
        );

        return;
      }


      const token =
        getAuthToken();


      if (!token) {
        setErrorMessage(
          language === "BM"

            ? "Sesi RESYNQ tidak tersedia. Sila log masuk semula."

            : "Your RESYNQ session is unavailable. Please log in again."
        );

        return;
      }


      try {
        setSaving(
          true
        );


        const response =
          await fetch(
            `${API_BASE_URL}/api/records`,
            {
              method:
                "POST",

              headers: {
                "Content-Type":
                  "application/json",

                Authorization:
                  `Bearer ${token}`,
              },

              body:
                JSON.stringify({
                  category:
                    form.category,

                  materialType:
                    form.materialType,

                  language:
                    form.language,

                  publicationYear:
                    form.publicationYear
                      ? Number(
                          form.publicationYear
                        )
                      : null,

                  title:
                    form.title.trim(),

                  author:
                    form.author.trim(),

                  isbn:
                    form.isbn.trim() ||
                    null,

                  pageCount:
                    form.pageCount
                      ? Number(
                          form.pageCount
                        )
                      : null,

                  publisher:
                    form.publisher.trim() ||
                    null,

                  websiteUrl:
                    form.websiteUrl.trim() ||
                    null,

                  summary:
                    form.summary.trim(),

                  lesson:
                    form.lesson.trim(),

                  status:
                    "DRAFT",
                }),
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
            "Unable to save the record."
          );
        }


        if (
          data.duplicate ===
          true
        ) {
          setSuccessMessage(
            language === "BM"

              ? "Rekod sedia ada telah dikemas kini. Tiada rekod pendua dicipta."

              : "Existing record updated. No duplicate was created."
          );

          return;
        }


        setSuccessMessage(
          mode === "draft"

            ? (
                language === "BM"
                  ? "Draf berjaya disimpan dalam RESYNQ."
                  : "Draft saved successfully in RESYNQ."
              )

            : (
                language === "BM"
                  ? "Rekod sandaran berjaya dilindungi."
                  : "Backup record protected successfully."
              )
        );


        if (
          mode === "backup"
        ) {
          setForm(
            getInitialForm()
          );
        }

      } catch (
        error
      ) {
        console.error(
          "RESYNQ Backup save failed:",
          error
        );


        setErrorMessage(
          error.message ||
          (
            language === "BM"
              ? "Rekod tidak dapat disimpan."
              : "Unable to save record."
          )
        );

      } finally {
        setSaving(
          false
        );
      }
    };


  return (
    <main className="resynq-dashboard backup-page">

      <AppSidebar
        activePage="backup"
      />


      <section className="dashboard-main backup-main">

        {/* =================================================
            TOPBAR
            ================================================= */}

        <header className="dashboard-topbar backup-topbar">

          <div className="dashboard-search backup-search">

            <img
              src={
                searchIcon
              }
              alt=""
              className="dashboard-search-icon"
            />


            <input
              type="search"
              value={
                searchQuery
              }
              onChange={(
                event
              ) =>
                setSearchQuery(
                  event.target.value
                )
              }
              placeholder={
                language === "BM"

                  ? "Cari rekod, buku atau topik..."

                  : "Search your records, books, or topics..."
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
              className="backup-bell-button"
              aria-label="Notifications"
            >

              <BellIcon />

              <span />

            </button>


            <span className="dashboard-topbar-divider" />


            <button
              type="button"
              className="dashboard-profile"
            >

              <span className="dashboard-profile-avatar">

                {
                  initials
                }

              </span>


              <span className="dashboard-profile-copy">

                <strong>

                  {
                    user.fullName
                  }

                </strong>


                <small>

                  {
                    user.schoolName
                  }

                </small>

              </span>


              <span className="dashboard-profile-chevron">

                <ChevronDown />

              </span>

            </button>

          </div>

        </header>


        {/* =================================================
            HERO
            ================================================= */}

        <section
  className={`backup-hero ${
    String(language).toLowerCase() === "bm"
      ? ""
      : "backup-hero-en"
  }`}
>

          <div className="backup-hero-image" />

          <div className="backup-hero-overlay" />


          <div className="backup-hero-copy">

            <span className="backup-hero-eyebrow">

              {
                language === "BM"
                  ? "SANDARAN"
                  : "BACKUP"
              }

            </span>


            <h1>

              {
                language === "BM"
                  ? (
                      <>
                        Lindungi Kemajuan
                        {" "}
                        <span>
                          Bacaan Anda
                        </span>
                      </>
                    )
                  : (
                      <>
                        Backup Your
                        {" "}
                        <span>
                          Reading Progress
                        </span>
                      </>
                    )
              }

            </h1>


            <p>

              {
                language === "BM"

                  ? "Simpan salinan selamat perjalanan bacaan anda. Kemajuan anda kekal bersama RESYNQ walaupun AINS tidak tersedia."

                  : "Keep a secure copy of your reading journey. Your progress stays protected in RESYNQ even when AINS is unavailable."
              }

            </p>

          </div>


          <div className="backup-hero-quote">

            <span>
              YOUR
            </span>

            <span>
              KNOWLEDGE
            </span>

            <span>
              ALWAYS WITH YOU
            </span>

            <i />

          </div>

        </section>


       
       
        <div className="backup-body">

          <section className="backup-record-card">

            <header className="backup-record-header">

              <span className="backup-record-header-icon">

                <GoldIcon
                  src={
                    databaseGoldIcon
                  }
                  className="is-large"
                />

              </span>


              <div>

                <h2>

                  {
                    language === "BM"
                      ? "Rekod Sandaran Baharu"
                      : "New Backup Record"
                  }

                </h2>


                <p>

                  {
                    language === "BM"

                      ? "Simpan butiran bahan bacaan anda dan teruskan semula apabila AINS tersedia."

                      : "Save your reading details securely and continue again when AINS becomes available."
                  }

                </p>

              </div>

            </header>


            {
              successMessage && (

                <div className="backup-feedback success">

                  <span />


                  {
                    successMessage
                  }

                </div>

              )
            }


            {
              errorMessage && (

                <div className="backup-feedback error">

                  <span />


                  {
                    errorMessage
                  }

                </div>

              )
            }


            {/* =================================================
                FORM GRID
                ================================================= */}

            <div className="backup-grid">

              {/* CATEGORY */}

              <div className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Kategori"
                      : "Category"
                  }

                  <i>
                    *
                  </i>

                </span>


                <ResynqSelect
                  value={
                    form.category
                  }
                  onChange={(
                    value
                  ) =>
                    updateField(
                      "category",
                      value
                    )
                  }
                  placeholder={
                    language === "BM"
                      ? "Pilih kategori"
                      : "Select a category"
                  }
                  ariaLabel="Category"
                  icon={
                    <GoldIcon
                      src={
                        bookGoldIcon
                      }
                    />
                  }
                  options={
                    categoryOptions
                  }
                />

              </div>


              {/* MATERIAL */}

              <div className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Jenis Bahan"
                      : "Material Type"
                  }

                  <i>
                    *
                  </i>

                </span>


                <ResynqSelect
                  value={
                    form.materialType
                  }
                  onChange={(
                    value
                  ) =>
                    updateField(
                      "materialType",
                      value
                    )
                  }
                  placeholder={
                    language === "BM"
                      ? "Pilih jenis bahan"
                      : "Select material type"
                  }
                  ariaLabel="Material type"
                  icon={
                    <GoldIcon
                      src={
                        documentGoldIcon
                      }
                    />
                  }
                  options={
                    materialOptions
                  }
                />

              </div>


              {/* LANGUAGE */}

              <div className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Bahasa"
                      : "Language"
                  }

                  <i>
                    *
                  </i>

                </span>


                <ResynqSelect
                  value={
                    form.language
                  }
                  onChange={(
                    value
                  ) =>
                    updateField(
                      "language",
                      value
                    )
                  }
                  placeholder={
                    language === "BM"
                      ? "Pilih bahasa"
                      : "Select language"
                  }
                  ariaLabel="Language"
                  icon={
                    <GoldIcon
                      src={
                        languageGoldIcon
                      }
                    />
                  }
                  options={
                    languageOptions
                  }
                />

              </div>


              {/* YEAR */}

              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Tahun Penerbitan"
                      : "Publication Year"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        calendarGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength="4"
                    value={
                      form.publicationYear
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "publicationYear",
                        event.target.value
                          .replace(
                            /\D/g,
                            ""
                          )
                      )
                    }
                    placeholder="e.g. 2023"
                  />

                </div>

              </label>


              {/* TITLE */}

              <label className="backup-field backup-span-2">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Tajuk"
                      : "Title"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        bookGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="text"
                    value={
                      form.title
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "title",
                        event.target.value
                      )
                    }
                    placeholder={
                      language === "BM"
                        ? "Masukkan tajuk bahan bacaan"
                        : "Enter the title of the reading material"
                    }
                  />

                </div>

              </label>


              {/* AUTHOR */}

              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Pengarang"
                      : "Author"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        authorGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="text"
                    value={
                      form.author
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "author",
                        event.target.value
                      )
                    }
                    placeholder={
                      language === "BM"
                        ? "Masukkan nama pengarang"
                        : "Enter author name"
                    }
                  />

                </div>

              </label>

              

              {/* ISBN */}

              <label className="backup-field">

                <span className="backup-label">

                  ISBN

                  <small>

                    {
                      language === "BM"
                        ? "Pilihan"
                        : "Optional"
                    }

                  </small>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        isbnGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="text"
                    value={
                      form.isbn
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "isbn",
                        event.target.value
                      )
                    }
                    placeholder="e.g. 9780123456789"
                  />

                </div>

              </label>


              {/* PAGE COUNT */}

              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Bilangan Halaman"
                      : "Page Count"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        documentGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="number"
                    min="1"
                    value={
                      form.pageCount
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "pageCount",
                        event.target.value
                      )
                    }
                    placeholder="e.g. 320"
                  />

                </div>

              </label>


              {/* PUBLISHER */}

              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Penerbit"
                      : "Publisher"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        publisherGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="text"
                    value={
                      form.publisher
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "publisher",
                        event.target.value
                      )
                    }
                    placeholder={
                      language === "BM"
                        ? "Nama penerbit"
                        : "Enter publisher name"
                    }
                  />

                </div>

              </label>


              {/* WEBSITE */}

              <label className="backup-field backup-span-2">

                <span className="backup-label">

                  Website URL

                  <small>

                    {
                      language === "BM"
                        ? "Pilihan"
                        : "Optional"
                    }

                  </small>

                </span>


                <div className="backup-input">

                  <span>

                    <GoldIcon
                      src={
                        linkGoldIcon
                      }
                    />

                  </span>


                  <input
                    type="url"
                    value={
                      form.websiteUrl
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "websiteUrl",
                        event.target.value
                      )
                    }
                    placeholder="https://"
                  />

                </div>

              </label>

            </div>


            {/* AI guidance: optional, no form submission or DB write. */}
            <AIReadingAssistantModal
            
              materialType={form.materialType}
              title={form.title}
              author={form.author}
              bookLanguage={form.language}
              interfaceLanguage={language}
              currentSummary={form.summary}
              currentLesson={form.lesson}
              currentFields={{
                publicationYear: form.publicationYear,
                publisher: form.publisher,
                pageCount: form.pageCount,
                isbn: form.isbn,
              }}
              onApply={(suggestions = {}) => {
                // Both flattened suggestions and source-linked metadata objects are accepted.
                // Each accepted value goes into an EXISTING form input, not a new UI box.
                const asText = (candidate) => {
                  const raw = candidate && typeof candidate === "object"
                    ? candidate.value
                    : candidate;
                  return raw == null ? "" : String(raw).trim();
                };
                const getSuggestedField = (key) => {
                  const directlyProvided = asText(suggestions[key]);
                  if (directlyProvided) return directlyProvided;
                  const sourceField = suggestions.metadata?.[key]
                    ?? suggestions.fields?.[key]
                    ?? (suggestions.selectedEdition?.formatMatch !== false
                      ? suggestions.selectedEdition?.fields?.[key]
                      : undefined);
                  return asText(sourceField);
                };
                // Never replace information that the student already typed.
                setForm((previous) => ({
                  ...previous,
                  summary: String(previous.summary ?? "").trim() || asText(suggestions.summary),
                  lesson: String(previous.lesson ?? "").trim() || asText(suggestions.lesson),
                  publicationYear: String(previous.publicationYear ?? "").trim() || getSuggestedField("publicationYear"),
                  publisher: String(previous.publisher ?? "").trim() || getSuggestedField("publisher"),
                  pageCount: String(previous.pageCount ?? "").trim() || getSuggestedField("pageCount"),
                  isbn: String(previous.isbn ?? "").trim() || getSuggestedField("isbn"),
                }));
                setSuccessMessage("");
                setErrorMessage("");
              }}
            />

            {/* =================================================
                REFLECTION
                ================================================= */}

            <div className="backup-reflection">

              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Rumusan"
                      : "Summary"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-textarea">

                  <span>

                    <GoldIcon
                      src={
                        summaryGoldIcon
                      }
                    />

                  </span>


                  <textarea
                    maxLength="1000"
                    value={
                      form.summary
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "summary",
                        event.target.value
                      )
                    }
                    placeholder={
                      language === "BM"
                        ? "Tulis rumusan ringkas bahan..."
                        : "Write a brief summary of the material..."
                    }
                  />


                  <small>

                    {
                      form.summary.length
                    }
                    /1000

                  </small>

                </div>

              </label>


              <label className="backup-field">

                <span className="backup-label">

                  {
                    language === "BM"
                      ? "Pengajaran"
                      : "Lesson"
                  }

                  <i>
                    *
                  </i>

                </span>


                <div className="backup-textarea">

                  <span>

                    <GoldIcon
                      src={
                        bookGoldIcon
                      }
                    />

                  </span>


                  <textarea
                    maxLength="1000"
                    value={
                      form.lesson
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "lesson",
                        event.target.value
                      )
                    }
                    placeholder={
                      language === "BM"
                        ? "Apakah pengajaran yang anda peroleh?"
                        : "What did you learn from this material?"
                    }
                  />


                  <small>

                    {
                      form.lesson.length
                    }
                    /1000

                  </small>

                </div>

              </label>

            </div>


            {/* =================================================
                BUTTONS
                ================================================= */}

            {/* Required-field note. Drafts may be incomplete; backup is checked for AINS readiness. */}
            <p
              className="backup-validation-guidance"
              style={{ fontSize: "12px", color: "#687788", lineHeight: 1.6, margin: "8px 0 12px" }}
            >
              {language === "BM"
                ? "* Untuk Simpan Rekod Sandaran: tahun penerbitan, bilangan halaman dan penerbit diperlukan. Simpan Draf membenarkan rekod belum lengkap."
                : "* For Save Backup Record: publication year, page count and publisher are required. Save Draft allows incomplete records."}
            </p>

            <div className="backup-record-actions">

              <button
                type="button"
                className="backup-save-draft"
                disabled={
                  saving
                }
                onClick={() =>
                  saveRecord(
                    "draft"
                  )
                }
              >

                <GoldIcon
                  src={
                    documentGoldIcon
                  }
                  className="button-icon"
                />


                <span>

                  {
                    language === "BM"
                      ? "Simpan Draf"
                      : "Save Draft"
                  }

                </span>

              </button>


              <button
                type="button"
                className="backup-save-primary"
                disabled={
                  saving
                }
                onClick={() =>
                  saveRecord(
                    "backup"
                  )
                }
              >

                <GoldIcon
                  src={
                    databaseGoldIcon
                  }
                  className="button-icon"
                />


                <span>

                  {
                    saving
                      ? (
                          language === "BM"
                            ? "Menyimpan..."
                            : "Saving..."
                        )

                      : (
                          language === "BM"
                            ? "Simpan Rekod Sandaran"
                            : "Save Backup Record"
                        )
                  }

                </span>


                <ArrowRight />

              </button>

            </div>

          </section>


          {/* =================================================
              RIGHT PANEL
              ================================================= */}

          <aside className="backup-protection-card">

            <header className="backup-protection-header">

              <span>

                <GoldIcon
                  src={
                    databaseGoldIcon
                  }
                  className="is-large"
                />

              </span>


              <div>

                <h2>

                  {
                    language === "BM"
                      ? "Rekod Anda Sentiasa Dilindungi"
                      : "Your Records, Always Protected"
                  }

                </h2>


                <p>

                  {
                    language === "BM"

                      ? "RESYNQ menyimpan kemajuan anda untuk kesinambungan dan pemulihan."

                      : "RESYNQ protects your progress for continuity and recovery."
                  }

                </p>

              </div>

            </header>


            <div className="backup-protection-features">

              <div>

                <span>

                  <GoldIcon
                    src={
                      documentGoldIcon
                    }
                  />

                </span>


                <div>

                  <strong>

                    {
                      language === "BM"
                        ? "Dilindungi Semasa Mengisi"
                        : "Protected While You Work"
                    }

                  </strong>


                  <p>

                    {
                      language === "BM"
                        ? "Kemajuan anda tidak perlu hilang."
                        : "Your progress does not have to disappear."
                    }

                  </p>

                </div>

              </div>


              <div>

                <span>

                  <GoldIcon
                    src={
                      databaseGoldIcon
                    }
                  />

                </span>


                <div>

                  <strong>
                    RESYNQ Backup
                  </strong>


                  <p>

                    {
                      language === "BM"
                        ? "Rekod disimpan dalam pangkalan data RESYNQ."
                        : "Your backup is stored securely in RESYNQ."
                    }

                  </p>

                </div>

              </div>


              <div>

                <span>

                  <GoldIcon
                    src={
                      linkGoldIcon
                    }
                  />

                </span>


                <div>

                  <strong>

                    {
                      language === "BM"
                        ? "Sedia Untuk Pemulihan"
                        : "Recovery Ready"
                    }

                  </strong>


                  <p>

                    {
                      language === "BM"
                        ? "Teruskan semula apabila AINS tersedia."
                        : "Continue again when AINS becomes available."
                    }

                  </p>

                </div>

              </div>

            </div>


            <div className="backup-system-box">

              <div className="backup-system-title">

                <strong>

                  {
                    language === "BM"
                      ? "Status Sistem"
                      : "System Status"
                  }

                </strong>


                <span>

                  <i />


                  {
                    language === "BM"
                      ? "Sedia"
                      : "Ready"
                  }

                </span>

              </div>


              <p>

                {
                  language === "BM"
                    ? "RESYNQ sedia menerima rekod sandaran."
                    : "RESYNQ is ready to protect your record."
                }

              </p>


              <div className="backup-system-quote">

                <p>

                  {
                    language === "BM"
                      ? (
                          <>
                            Simpan hari ini.
                            <br />
                            Sambung semula esok.
                          </>
                        )
                      : (
                          <>
                            Protected today.
                            <br />
                            Ready when you return.
                          </>
                        )
                  }

                </p>


                <small>
                  RESYNQ
                </small>

              </div>

            </div>

          </aside>

        </div>

      </section>

    </main>
  );
}


export default Backup;
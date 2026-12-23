import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import resynqMark from "../assets/resynq-mark.png";

import homeIcon from "../assets/dashboard-icons/dashboard-home.png";
import recordsIcon from "../assets/dashboard-icons/dashboard-records.png";
import backupIcon from "../assets/dashboard-icons/dashboard-backup.png";
import recoveryIcon from "../assets/dashboard-icons/dashboard-recovery.png";
import companionIcon from "../assets/dashboard-icons/dashboard-companion.png";
import settingsIcon from "../assets/dashboard-icons/dashboard-settings.png";

import { useLanguage } from "../context/LanguageContext.jsx";

const SIDEBAR_STORAGE_KEY = "resynqSidebarCollapsed";

// The provided LanguageContext exposes "language" but may not expose "t".
// Use its translation function when present, otherwise translate safely here.
// This avoids the earlier "t is not a function" sidebar crash.
const NAV_LABELS = {
  EN: {
    "nav.dashboard": "Dashboard",
    "nav.myRecords": "My Records",
    "nav.backup": "Backup",
    "nav.recovery": "Recovery",
    "nav.school": "School",
    "nav.companion": "Browser Companion",
    "nav.settings": "Settings",
    "common.soon": "SOON",
  },
  BM: {
    "nav.dashboard": "Papan Pemuka",
    "nav.myRecords": "Rekod Saya",
    "nav.backup": "Sandaran",
    "nav.recovery": "Pemulihan",
    "nav.school": "Sekolah",
    "nav.companion": "Browser Companion",
    "nav.settings": "Tetapan",
    "common.soon": "AKAN DATANG",
  },
};

function AppSidebar({ activePage = "" }) {
  const navigate = useNavigate();
  const sidebarRef = useRef(null);

  // Only this presentation preference is stored. No auth/record data changes.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  // Every RESYNQ page already uses .resynq-dashboard around AppSidebar.
  // Change only that page's grid. No App.jsx or page-by-page edits needed.
  useLayoutEffect(() => {
    const layout = sidebarRef.current?.closest(".resynq-dashboard");
    if (!layout) return undefined;

    layout.classList.toggle("is-sidebar-collapsed", collapsed);
    return () => layout.classList.remove("is-sidebar-collapsed");
  }, [collapsed]);

  // Optional: reflect sidebar preference changes made in another browser tab.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === SIDEBAR_STORAGE_KEY) {
        setCollapsed(event.newValue === "true");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const changeCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    } catch {
      // Keep functioning if storage is disabled.
    }
  };

  const languageContext = useLanguage();

  const language =
    String(languageContext?.language || "EN").toUpperCase() === "BM"
      ? "BM"
      : "EN";

  const t = (key) => {
    if (typeof languageContext?.t === "function") {
      const translated = languageContext.t(key);
      if (translated && translated !== key) return translated;
    }
    return NAV_LABELS[language][key] || NAV_LABELS.EN[key] || key;
  };

  const navigationItems = [
    {
      id: "dashboard",
      label: t("nav.dashboard"),
      icon: homeIcon,
      path: "/dashboard",
    },
    {
      id: "records",
      label: t("nav.myRecords"),
      icon: recordsIcon,
      path: "/my-records",
    },
    {
      id: "backup",
      label: t("nav.backup"),
      icon: backupIcon,
      path: "/backup",
    },
    {
      id: "recovery",
      label: t("nav.recovery"),
      icon: recoveryIcon,
      path: "/recovery", // Newly enabled. No "comingSoon" here.
    },
    {
      id: "companion",
      label: t("nav.companion"),
      icon: companionIcon,
      path: "/extension-setup",
    },
    {
      id: "settings",
      label: t("nav.settings"),
      icon: settingsIcon,
      path: "/settings",
    },
  ];

  const handleNavigation = (item) => {
    if (item.comingSoon || !item.path) return;
    if (item.id === activePage) return;
    navigate(item.path);
  };

  return (
    <>
    <aside id="resynq-primary-sidebar" className="dashboard-sidebar" ref={sidebarRef} aria-hidden={collapsed}>
      {/* Brand: same classes and assets as your existing sidebar */}
      <button
        type="button"
        className="dashboard-sidebar-brand"
        onClick={() => navigate("/dashboard")}
        aria-label="RESYNQ Dashboard"
      >
        <img src={resynqMark} alt="" className="dashboard-brand-logo" />
        <span>RESYNQ</span>
      </button>

      <nav className="dashboard-sidebar-nav" aria-label="Main navigation">
        {navigationItems.map((item) => {
          const isActive = item.id === activePage;

          return (
            <button
              type="button"
              key={item.id}
              className={[
                "dashboard-nav-item",
                isActive ? "is-active" : "",
                item.comingSoon ? "is-coming" : "",
              ].filter(Boolean).join(" ")}
              onClick={() => handleNavigation(item)}
              disabled={Boolean(item.comingSoon)}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="dashboard-nav-icon">
                <img src={item.icon} alt="" />
              </span>

              <span className="dashboard-nav-label">{item.label}</span>

              {item.comingSoon && (
                <span className="dashboard-nav-coming">
                  {t("common.soon")}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Existing decorative sidebar artwork: unchanged */}
      <div className="dashboard-sidebar-art">
        <div className="dashboard-sidebar-art-image" />
        <div className="dashboard-sidebar-art-overlay" />
        <div className="dashboard-sidebar-art-content">
          <p>
            {language === "BM" ? (
              <>
                Rekod anda.
                <br />
                Sentiasa bersama anda.
              </>
            ) : (
              <>
                Your records.
                <br />
                Always with you.
              </>
            )}
          </p>
          <span />
        </div>
      </div>
  </aside>

  {/* Sidebar toggle stays fully INSIDE the sidebar when open.
      When hidden, the restore button moves to the bottom-left of the
      screen, away from the shared search bar and header controls. */}
  <button
    type="button"
    className={`resynq-sidebar-control ${collapsed ? "is-closed" : "is-open"}`}
    onClick={changeCollapsed}
    aria-label={collapsed
      ? (language === "BM" ? "Buka menu sisi" : "Show sidebar")
      : (language === "BM" ? "Sembunyikan menu sisi" : "Hide sidebar")}
    aria-expanded={!collapsed}
    aria-controls="resynq-primary-sidebar"
    title={collapsed
      ? (language === "BM" ? "Buka menu" : "Show menu")
      : (language === "BM" ? "Sembunyikan menu" : "Hide menu")}
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <path d="M9 3v18" />
      {collapsed ? <path d="m13 9 3 3-3 3" /> : <path d="m16 9-3 3 3 3" />}
    </svg>
    {collapsed && <span>{language === "BM" ? "Menu" : "Menu"}</span>}
  </button>
  </>
);
}

export default AppSidebar;

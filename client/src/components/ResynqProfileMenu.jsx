import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";
import "../styles/profile-menu.css";

/*
 * RESYNQ shared Profile Menu
 * Add to Dashboard, My Records, Backup and Recovery.
 * Does not change reading records or database tables.
 */

const IDENTITY_STORAGE_KEYS = [
  "resynqToken",
  "token",
  "resynqUser",
  "resynqUserEmail",
  "resynqUserName",
  "resynqFullName",
  "fullName",
  "userName",
  "email",
];

function initialsOf(fullName) {
  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length > 1) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (parts[0] || "R").slice(0, 2).toUpperCase();
}

function clearCompanionIdentity() {
  // A matching RESYNQ Browser Companion can acknowledge this command.
  // No extension installed or no reply: continue sign-out after 900ms.
  return new Promise((resolve) => {
    let completed = false;
    let timer;

    const finish = () => {
      if (completed) return;
      completed = true;
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      resolve();
    };

    const onMessage = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (event.data?.source === "RESYNQ_COMPANION" &&
          event.data?.type === "RESYNQ_USER_CLEARED") {
        finish();
      }
    };

    window.addEventListener("message", onMessage);
    timer = window.setTimeout(finish, 900);

    try {
      window.postMessage({
        source: "RESYNQ_WEB_APP",
        type: "RESYNQ_CLEAR_USER",
      }, window.location.origin);
    } catch {
      finish();
    }
  });
}

function clearWebIdentity() {
  for (const store of [window.localStorage, window.sessionStorage]) {
    for (const key of IDENTITY_STORAGE_KEYS) {
      store.removeItem(key);
    }
  }
  // Deliberately preserves reading records, local autosave drafts,
  // and any non-auth extension queues. Never use storage.clear().
}

export default function ResynqProfileMenu({ user = {} }) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isBM = String(language || "EN").toLowerCase() === "bm";
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const wrapperRef = useRef(null);

  const fullName = String(user.fullName || user.full_name || "RESYNQ User").trim();
  const schoolName = String(user.schoolName || user.school_name || user.school?.name || "").trim();
  const email = String(user.email || "").trim();

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeydown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKeydown);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKeydown);
    };
  }, [open]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);

    try {
      await clearCompanionIdentity();
    } finally {
      clearWebIdentity();
      setOpen(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="resynq-profile-shell" ref={wrapperRef}>
      <button
        type="button"
        className="dashboard-profile resynq-profile-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={isBM ? "Buka menu profil" : "Open profile menu"}
      >
        <span className="dashboard-profile-avatar">{initialsOf(fullName)}</span>
        <span className="dashboard-profile-copy">
          <strong>{fullName}</strong>
          <small>{schoolName}</small>
        </span>
        <span className="dashboard-profile-chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" width="18" height="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      {open && (
        <div className="resynq-profile-dropdown" role="dialog" aria-label={isBM ? "Menu akaun" : "Account menu"}>
          <div className="resynq-profile-dropdown-title">
            {isBM ? "AKAUN RESYNQ" : "RESYNQ ACCOUNT"}
          </div>
          <div className="resynq-profile-identity">
            <span className="resynq-profile-identity-avatar">{initialsOf(fullName)}</span>
            <div className="resynq-profile-identity-copy">
              <strong>{fullName}</strong>
              {schoolName && <small>{schoolName}</small>}
              {email && <small title={email}>{email}</small>}
            </div>
          </div>
          <div className="resynq-profile-separator" />
          <button
            type="button"
            className="resynq-profile-signout"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
            </svg>
            {signingOut
              ? (isBM ? "Sedang log keluar..." : "Signing out...")
              : (isBM ? "Log Keluar" : "Sign Out")}
          </button>
          <p className="resynq-profile-privacy-note">
            {isBM
              ? "Rekod bacaan tersimpan tidak dipadam apabila anda log keluar."
              : "Signing out does not delete your saved reading records."}
          </p>
        </div>
      )}
    </div>
  );
}

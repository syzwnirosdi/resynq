import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import "./LanguageToggle.css";


function LanguageToggle() {
  const {
    language,
    setLanguage,
  } = useLanguage();


  return (
    <div
      className="resynq-language-toggle"
      role="group"
      aria-label="Language"
    >

      <button
        type="button"
        className={
          language === "BM"
            ? "active"
            : ""
        }
        onClick={() =>
          setLanguage("BM")
        }
        aria-pressed={
          language === "BM"
        }
      >
        BM
      </button>


      <button
        type="button"
        className={
          language === "EN"
            ? "active"
            : ""
        }
        onClick={() =>
          setLanguage("EN")
        }
        aria-pressed={
          language === "EN"
        }
      >
        EN
      </button>

    </div>
  );
}


export default LanguageToggle;
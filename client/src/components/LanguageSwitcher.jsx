import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import "../styles/languageSwitcher.css";


function LanguageSwitcher() {
  const {
    language,
    setLanguage,
  } =
    useLanguage();


  return (
    <div
      className="resynq-language-switcher"
      aria-label="Language selection"
    >

      <button
        type="button"
        className={
          language === "BM"
            ? "is-active"
            : ""
        }
        onClick={() =>
          setLanguage(
            "BM"
          )
        }
      >
        BM
      </button>


      <span />


      <button
        type="button"
        className={
          language === "EN"
            ? "is-active"
            : ""
        }
        onClick={() =>
          setLanguage(
            "EN"
          )
        }
      >
        EN
      </button>

    </div>
  );
}


export default LanguageSwitcher;
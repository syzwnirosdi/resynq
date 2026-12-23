import {
  createContext,
  useContext,
  useMemo,
  useState,
} from "react";


const LanguageContext =
  createContext(null);


function normalizeLanguage(value) {
  const normalized =
    String(value || "")
      .trim()
      .toUpperCase();

  return normalized === "BM"
    ? "BM"
    : "EN";
}


export function LanguageProvider({
  children,
}) {
  const [language, setLanguageState] =
    useState(() => {
      const savedLanguage =
        localStorage.getItem(
          "resynqLanguage"
        );

      return normalizeLanguage(
        savedLanguage || "EN"
      );
    });


  const setLanguage = (
    nextLanguage
  ) => {
    const normalized =
      normalizeLanguage(
        nextLanguage
      );

    setLanguageState(
      normalized
    );

    localStorage.setItem(
      "resynqLanguage",
      normalized
    );
  };


  const toggleLanguage = () => {
    setLanguage(
      language === "BM"
        ? "EN"
        : "BM"
    );
  };


  const value =
    useMemo(
      () => ({
        language,
        setLanguage,
        toggleLanguage,
        isBM:
          language === "BM",
        isEN:
          language === "EN",
      }),
      [language]
    );


  return (
    <LanguageContext.Provider
      value={value}
    >
      {children}
    </LanguageContext.Provider>
  );
}


export function useLanguage() {
  const context =
    useContext(
      LanguageContext
    );


  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider."
    );
  }


  return context;
}


export default LanguageContext;
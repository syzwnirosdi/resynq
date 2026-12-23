import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/brand.css";
import App from "./App.jsx";

import {
  LanguageProvider,
} from "./context/LanguageContext.jsx";

import {
  RegistrationProvider,
} from "./context/RegistrationContext.jsx";

import "./index.css";

createRoot(
  document.getElementById("root")
).render(
  <StrictMode>

    <LanguageProvider>

      <RegistrationProvider>

        <App />

      </RegistrationProvider>

    </LanguageProvider>

  </StrictMode>
);
import ErrorBoundary from "./shared/components/ErrorBoundary";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import i18n from "./i18n";
import "./index.css";

document.documentElement.dataset.theme =
  localStorage.getItem("mdms-theme") || "light";

document.documentElement.lang = i18n.language || "en";
i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
  localStorage.setItem("mdms-language", language);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ArtProvider } from "./art";
import { I18nProvider } from "./i18n";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider><ArtProvider><App /></ArtProvider></I18nProvider>
  </StrictMode>,
);

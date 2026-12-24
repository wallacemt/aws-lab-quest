import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { I18nProvider } from "./i18n";
import "./styles.css";
import "./acts/shared/tokens.css";
import "./acts/acts.css";
import "./acts/acts-2-3.css";
import "./acts/acts-labs-tower.css";
import "./acts/footer.css";
import "./loading/loading.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);

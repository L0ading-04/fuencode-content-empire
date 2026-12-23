import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./lib/auth";
import { applyTheme } from "./lib/theme";
import { isEmbedded, startMotion } from "./lib/motion";

applyTheme();
if (isEmbedded()) document.documentElement.setAttribute("data-embed", "");
startMotion();

// HashRouter: funciona en cualquier hosting estático sin reglas de reescritura.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
);

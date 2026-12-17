import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { I18nProvider } from "./i18n/I18nContext.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import "./styles/theme.css";
import "./styles/uzhavan.css";
import "./styles/linkedin.css";
import "./pages/auth/auth-base.css";
import { setupNative } from "./native.js";

// Hash URLs let the single-file build open straight from the file system; normal builds use clean URLs.
const Router = import.meta.env.VITE_ROUTER === "hash" ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <I18nProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </I18nProvider>
    </Router>
  </React.StrictMode>
);

setupNative();

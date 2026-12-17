// The separate administrator app (admin.html). It is built and deployed on its own, but it talks to the same
// server and database as the public app — live: the Go/Gin API at VITE_API_BASE; preview: this browser's demo
// data, shared with the public app when both pages are served from the same site.
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminApp from "./admin/AdminApp.jsx";
import { I18nProvider } from "./i18n/I18nContext.jsx";
import "./styles/theme.css";
import "./styles/uzhavan.css";
import "./styles/linkedin.css";

const Router = import.meta.env.VITE_ROUTER === "hash" ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <I18nProvider>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </I18nProvider>
    </Router>
  </React.StrictMode>
);

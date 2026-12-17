import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import AdminApp from "./admin/AdminApp.jsx";
import { I18nProvider } from "./i18n/I18nContext.jsx";
// Admin text font, stored with the portal (includes Tamil).
import "@fontsource/mukta-malar/400.css";
import "@fontsource/mukta-malar/500.css";
import "@fontsource/mukta-malar/600.css";
import "@fontsource/mukta-malar/700.css";
import "./styles/theme.css";
import "./styles/uzhavan.css";
import "./styles/linkedin.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>
);

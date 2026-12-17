// Shows one of the mobile app's own screens inside the website, so both offer the same features.
// The app's styles are scoped to .nv-app (see postcss.config.js), and the app's language follows
// the website's language picker.
import { useMemo } from "react";
import { useLang } from "../context/LangContext";
import { I18nProvider } from "../app-shared/i18n/I18nContext.jsx";
import { isAppLang } from "../app-shared/i18n/langs.js";
import "../app-shared/styles/theme.css";
import "../app-shared/styles/uzhavan.css";
import "../app-shared/styles/linkedin.css";
import "../app-shared/styles/mobile-app.css";
import "../styles/app-embed.css";

export function AppI18n({ children }) {
  const { lang } = useLang();
  // Languages the app has built in; any other language is machine-translated by the website itself.
  const appLang = isAppLang(lang) ? lang : "en";
  useMemo(() => {
    try { localStorage.setItem("nv_app_lang", appLang); } catch { /* storage unavailable */ }
  }, [appLang]);
  return <I18nProvider key={appLang}>{children}</I18nProvider>;
}

export default function AppScreen({ children, wide = false }) {
  return (
    <AppI18n>
      <div className={`nv-app nv-app-embed${wide ? " nv-app-embed--wide" : ""}`}>{children}</div>
    </AppI18n>
  );
}

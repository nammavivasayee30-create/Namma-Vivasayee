import { createContext, useContext, useEffect, useState } from "react";
import { LANG_CODES, WEB_LANGS, switchLanguage } from "../utils/gtranslate";

const LangContext = createContext(null);
const LANG_KEY = "nv_web_lang";

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY) || "en";
      return LANG_CODES.includes(saved) ? saved : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== "en") {
      switchLanguage(lang);
    }
  }, [lang]);

  const setLang = (code) => {
    const next = LANG_CODES.includes(code) ? code : "en";
    setLangState(next);
    try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
    switchLanguage(next);
  };

  const pick = (obj) => {
    if (!obj) return {};
    if (lang !== "en" && obj[lang]) return obj[lang];
    return obj.en || obj;
  };

  const currentLang = WEB_LANGS.find((l) => l.code === lang) || WEB_LANGS[0];

  return (
    <LangContext.Provider value={{ lang, setLang, pick, isTa: lang === "ta", langs: WEB_LANGS, currentLang }}>
      {children}
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);

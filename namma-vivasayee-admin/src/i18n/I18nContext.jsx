import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { STRINGS } from "./strings.js";
import { LAYOUT } from "./strings4.js";
import { MORE } from "./strings2.js";
import { NEW } from "./strings3.js";
import { isAppLang } from "./langs.js";
import { pick as pickLang, tx } from "./dict.js";
import { GT_LANGUAGES, switchLanguage } from "../lib/gtranslate.js";

Object.assign(STRINGS.en, MORE.en, NEW.en, LAYOUT.en);
Object.assign(STRINGS.ta, MORE.ta, NEW.ta || {});

const I18nContext = createContext(null);
// "nv_lang" belongs to the Vivasayam pages (public/vivasayam/js/i18n.js); the app keeps its own key.
const STORAGE_KEY = "nv_app_lang";
const GT_CODES = GT_LANGUAGES.map((l) => l.code);

const readSaved = () => {
  try { return localStorage.getItem(STORAGE_KEY) || "en"; } catch { return "en"; }
};

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(readSaved);
  const [gtFailed, setGtFailed] = useState(false);

  // Tamil, English, Hindi, Kannada and Malayalam are built in (STRINGS + dictionaries).
  // Any further language starts from English and is machine-translated by GTranslate.
  const base = isAppLang(lang) ? lang : "en";
  const dict = STRINGS[base] || {};

  const t = useCallback((key, vars) => {
    let s = dict[key] ?? tx(STRINGS.en[key], base) ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  }, [dict, base]);

  const changeLang = useCallback(async (code) => {
    setLang(code);
    try { localStorage.setItem(STORAGE_KEY, code); } catch { /* storage unavailable */ }
    if (GT_CODES.includes(code)) {
      const ok = await switchLanguage(code);
      setGtFailed(!ok);
    } else {
      setGtFailed(false);
      if (typeof window.doGTranslate === "function") switchLanguage("en"); // undo machine translation
    }
  }, []);

  useEffect(() => {
    if (GT_CODES.includes(lang)) changeLang(lang); // re-apply a saved machine-translated language on reload
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { document.documentElement.lang = base; }, [base]);

  const value = useMemo(() => ({ lang, base, t, changeLang, gtFailed, dismissGt: () => setGtFailed(false) }), [lang, base, t, changeLang, gtFailed]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

// Pick the right language from a { en, ta } pair used in content data (other languages come from the dictionaries).
export const pick = (v, base) => pickLang(v, base);

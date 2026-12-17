// GTranslate connection (free "none" URL-structure widget: translates the page in place with JavaScript).
//
// How languages work in this app
// • The five app languages (English default, Tamil, Hindi, Kannada, Malayalam) use the app's own
//   strings and dictionaries (src/i18n), so they work offline and never go through GTranslate.
// • The extra languages below are translated by GTranslate. The app keeps its own language menu and calls
//   window.doGTranslate("en|<code>"), which GTranslate's widget defines when url_structure is "none".
// • Brand names and IDs are marked class="notranslate" so they are never machine-translated.
//
// To add or remove machine-translated languages, edit GT_LANGUAGES and the "languages" list below.

// Tamil, English, Hindi, Kannada and Malayalam are built into the app (src/i18n/langs.js).
// These extra languages are machine-translated by GTranslate when the device is online.
export const GT_LANGUAGES = [
  { code: "te", label: "తెలుగు" },
  { code: "mr", label: "मराठी" },
  { code: "bn", label: "বাংলা" },
  { code: "gu", label: "ગુજરાતી" },
];

export const GTRANSLATE_SETTINGS = {
  default_language: "en",
  languages: ["en", ...GT_LANGUAGES.map((l) => l.code)],
  wrapper_selector: ".gtranslate_wrapper",
  native_language_names: true,
  detect_browser_language: false,
  url_structure: "none",
};

export const GTRANSLATE_SCRIPT_SRC = "https://cdn.gtranslate.net/widgets/latest/dropdown.js";

const SCRIPT_ID = "gtranslate-widget-script";
let loading = null;

export function loadGTranslate() {
  if (typeof document === "undefined") return Promise.resolve(false);
  if (typeof window.doGTranslate === "function") return Promise.resolve(true);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    window.gtranslateSettings = GTRANSLATE_SETTINGS;
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = GTRANSLATE_SCRIPT_SRC;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => { loading = null; resolve(false); };
    document.body.appendChild(script);
  });
  return loading;
}

// code: "en" to restore the original page, or a GT_LANGUAGES code.
// Resolves true when the translation call was made.
export async function switchLanguage(code) {
  const ok = await loadGTranslate();
  if (!ok) return false;
  // The widget defines doGTranslate shortly after its script runs.
  for (let i = 0; i < 20 && typeof window.doGTranslate !== "function"; i++) {
    await new Promise((r) => setTimeout(r, 150));
  }
  if (typeof window.doGTranslate !== "function") return false;
  window.doGTranslate(`en|${code}`);
  return true;
}

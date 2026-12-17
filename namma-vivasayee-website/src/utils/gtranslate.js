export const WEB_LANGS = [
  { code: "en", label: "English", short: "EN", name: "English" },
  { code: "ta", label: "தமிழ்", short: "த", name: "Tamil" },
  { code: "kn", label: "ಕನ್ನಡ", short: "ಕ", name: "Kannada" },
  { code: "ml", label: "മലയാളം", short: "മ", name: "Malayalam" },
  { code: "hi", label: "हिन्दी", short: "हि", name: "Hindi" },
  { code: "te", label: "తెలుగు", short: "తె", name: "Telugu" },
];

export const LANG_CODES = WEB_LANGS.map((l) => l.code);

const SCRIPT_ID = "gtranslate-widget-script";
const GTRANSLATE_SCRIPT_SRC = "https://cdn.gtranslate.net/widgets/latest/dropdown.js";
let loading = null;

function ensureWrapper() {
  if (typeof document === "undefined") return;
  if (!document.querySelector(".gtranslate_wrapper")) {
    const div = document.createElement("div");
    div.className = "gtranslate_wrapper";
    div.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;";
    document.body.appendChild(div);
  }
}

export function loadGTranslate() {
  if (typeof document === "undefined") return Promise.resolve(false);
  ensureWrapper();
  if (typeof window.doGTranslate === "function") return Promise.resolve(true);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    window.gtranslateSettings = {
      default_language: "en",
      languages: LANG_CODES,
      wrapper_selector: ".gtranslate_wrapper",
      native_language_names: true,
      detect_browser_language: false,
      url_structure: "none",
    };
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

export async function switchLanguage(code) {
  if (!LANG_CODES.includes(code)) return false;
  const ok = await loadGTranslate();
  if (!ok) return false;
  for (let i = 0; i < 20 && typeof window.doGTranslate !== "function"; i++) {
    await new Promise((r) => setTimeout(r, 150));
  }
  if (typeof window.doGTranslate !== "function") return false;
  window.doGTranslate(`en|${code}`);
  return true;
}

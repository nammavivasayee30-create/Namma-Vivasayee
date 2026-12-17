// The five app languages. Each has hand-checked app text (src/i18n/strings*.js for English and Tamil,
// src/i18n/dict/<code>.json for the rest), speech recognition and Google text-to-speech voices.
export const LANGS = [
  { code: "ta", label: "தமிழ்", short: "த", locale: "ta-IN", name: "Tamil" },
  { code: "en", label: "English", short: "EN", locale: "en-IN", name: "English" },
  { code: "hi", label: "हिन्दी", short: "हि", locale: "hi-IN", name: "Hindi" },
  { code: "kn", label: "ಕನ್ನಡ", short: "ಕ", locale: "kn-IN", name: "Kannada" },
  { code: "ml", label: "മലയാളം", short: "മ", locale: "ml-IN", name: "Malayalam" },
];

export const LANG_CODES = LANGS.map((l) => l.code);
export const isAppLang = (code) => LANG_CODES.includes(code);
export const langInfo = (code) => LANGS.find((l) => l.code === code) || LANGS[1];
export const localeOf = (code) => langInfo(code).locale;

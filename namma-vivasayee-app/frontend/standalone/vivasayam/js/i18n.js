const translations = {
  en: {
    navTrending: "TRENDING",
    navVivasayam: "VIVASAYAM",
    navBookSlot: "BOOK MY SLOT",
    langToggle: "தமிழ்"
  },
  ta: {
    navTrending: "TRENDING",
    navVivasayam: "VIVASAYAM",
    navBookSlot: "BOOK MY SLOT",
    langToggle: "English"
  }
};

let currentLang = localStorage.getItem("nv_lang") || "ta";

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("nv_lang", lang);
  document.body.className = `lang-${lang}`;
  
  // Translate static UI elements
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang][key]) {
      el.textContent = translations[lang][key];
    }
  });
  
  // Translate toggle button
  const toggleBtn = document.getElementById("lang-toggle");
  if (toggleBtn) {
    toggleBtn.textContent = translations[lang].langToggle;
  }
  
  // Dispatch event so app can re-render dynamic content
  window.dispatchEvent(new Event("languageChanged"));
}

window.addEventListener("DOMContentLoaded", () => {
  setLanguage(currentLang);
  
  const toggleBtn = document.getElementById("lang-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      setLanguage(currentLang === "ta" ? "en" : "ta");
    });
  }
});

window.getLang = () => currentLang;

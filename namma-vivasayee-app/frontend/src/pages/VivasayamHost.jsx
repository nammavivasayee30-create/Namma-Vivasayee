import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useVivasayam } from "../api/vivasayam.js";
import { cityCounts, ensureCityFilter, filterByCity } from "./vivasayam/cityFilter.js";
import { ensureSlotButton } from "./vivasayam/slotButton.js";
import BookSlotDialog from "./vivasayam/BookSlotDialog.jsx";
import { apiAsset } from "../data/content.js";

const API_ROOT_SET = apiAsset("/api/") !== "/api/";

// Hosts your Vivasayam (Farming) and Book My Slot pages exactly as written — public/vivasayam/
// (index.html, css/style.css, js/data.js, js/i18n.js, js/app.js) is served byte-for-byte unchanged.
// This host only talks to that page from the outside, through the globals it already exposes:
//   • data      → replaces window.getData with the database version (GET /api/vivasayam), then fires
//                 the page's own "languageChanged" event so js/app.js re-renders. Until then js/data.js is used.
//   • language  → calls the page's setLanguage("en" | "ta") and follows its own toggle back to the app.
//   • routes    → /farming ⇄ "#/" and "#category/…", /book-slot ⇄ "#book" and "#service/…".
//   • TRENDING  → the page's TRENDING link (href="#") opens the app's Trending Vivasayee page.
//   • city      → a "Filter by city" dropdown is placed under the Book My Slot header after each render;
//                 the chosen cities filter the service centres handed to window.getData().
//   • slot      → a "Request a slot" button is placed on each service page; it opens the app's booking form,
//                 which sends the request to the administrators (Admin → Book My Slot).
const isBookHash = (h) => h === "book" || h.startsWith("service/");
const hashOf = (w) => (w?.location.hash || "").slice(1);
const FILTER_KEY = "nv_city_filter";
const readFilter = () => {
  try { const f = JSON.parse(localStorage.getItem(FILTER_KEY)); return { cities: Array.isArray(f?.cities) ? f.cities : [], everywhere: f?.everywhere !== false }; } catch { return { cities: [], everywhere: true }; }
};

export default function VivasayamHost() {
  const frameRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { base: appBase, changeLang, t } = useI18n();
  // Your Farming / Book My Slot page speaks English and Tamil; other app languages show it in English.
  const base = appBase === "ta" ? "ta" : "en";
  const data = useVivasayam();
  const [cityFilter, setCityFilter] = useState(readFilter);
  const [bookFor, setBookFor] = useState(null); // service id whose booking form is open
  const shown = useMemo(() => filterByCity(data, cityFilter), [data, cityFilter]);
  const counts = useMemo(() => cityCounts(data), [data]);
  const wantBook = location.pathname === "/book-slot";
  // Listeners attached inside the page read the latest values through refs.
  const live = useRef({});
  live.current = { base, changeLang, navigate, path: location.pathname, t, cityFilter, counts, shown, setCityFilter, setBookFor };

  const win = () => {
    try { return frameRef.current?.contentWindow || null; } catch { return null; }
  };

  // Push database content into the page (no change to its files).
  const pushData = useCallback(() => {
    const w = win();
    if (!w || !shown || typeof w.getData !== "function") return;
    // Uploaded images (/api/files/…) need the server address in the mobile app.
    const fixed = API_ROOT_SET ? JSON.parse(JSON.stringify(shown).replace(/"\/api\/files\//g, `"${apiAsset("/api/files/")}`)) : shown;
    w.getData = () => fixed;
    w.dispatchEvent(new Event("languageChanged"));
  }, [shown]);

  // Adds the city dropdown to the Book My Slot views whenever the page re-renders.
  const placeCityFilter = useCallback(() => {
    const w = win();
    if (!w) return;
    const L = live.current;
    ensureCityFilter(w.document, {
      filter: L.cityFilter,
      counts: L.counts,
      lang: typeof w.getLang === "function" ? w.getLang() : L.base,
      t: L.t,
      empty: !!(L.cityFilter.cities.length && L.shown && (L.shown.bookingServices || []).length === 0),
      onApply: (f) => {
        try { localStorage.setItem(FILTER_KEY, JSON.stringify(f)); } catch { /* storage blocked */ }
        L.setCityFilter(f);
      },
    });
  }, []);

  // Adds the "Request a slot" button to a service page whenever the page re-renders.
  const placeSlotButton = useCallback(() => {
    const w = win();
    if (!w) return;
    const L = live.current;
    ensureSlotButton(w.document, { label: L.t("bkRequest"), hint: L.t("bkHint"), onClick: (id) => L.setBookFor({ serviceId: id }) });
  }, []);

  const pushLang = useCallback(() => {
    const w = win();
    if (w && typeof w.setLanguage === "function" && typeof w.getLang === "function" && w.getLang() !== base) w.setLanguage(base);
  }, [base]);

  const onLoad = useCallback(() => {
    const w = win();
    if (!w) return;
    // Expose direct request slot callback to iframe
    w.onRequestSlot = (payload) => {
      live.current.setBookFor(payload);
    };
    // Keep the app route in step with the page's own navigation.
    w.addEventListener("hashchange", () => {
      // Book My Slot now runs in the app (Category → Service → Product); the farming pages stay here.
      const h = hashOf(w);
      if (isBookHash(h)) {
        const m = h.match(/^service\/([^/]+)/);
        live.current.navigate(m ? `/book-slot/${m[1]}` : "/book-slot");
        return;
      }
      if (live.current.path !== "/farming") live.current.navigate("/farming", { replace: true });
    });
    // Follow the page's own language button.
    w.addEventListener("languageChanged", () => {
      const l = typeof w.getLang === "function" ? w.getLang() : null;
      if (l && l !== live.current.base) live.current.changeLang(l); // the page's own EN / தமிழ் button
    });
    // TRENDING link → app page.
    w.document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a");
      if (a && a.getAttribute("href") === "#") { e.preventDefault(); live.current.navigate("/trending"); }
    }, true);
    const root = w.document.getElementById("app-root");
    if (root) new w.MutationObserver(() => { placeCityFilter(); placeSlotButton(); }).observe(root, { childList: true });
    pushLang();
    pushData();
    placeCityFilter();
    placeSlotButton();
  }, [pushData, pushLang, placeCityFilter, placeSlotButton]);

  useEffect(() => { pushData(); }, [pushData]);
  // Language changed: redraw the city dropdown in the new language.
  useEffect(() => {
    const w = win();
    w?.document.querySelector("[data-nv-city-filter]")?.remove();
    w?.document.querySelector("[data-nv-slot]")?.remove();
    placeCityFilter();
    placeSlotButton();
  }, [t, placeCityFilter, placeSlotButton]);
  useEffect(() => { pushLang(); }, [pushLang]);

  // App navigation (tab bar, menus) → page section.
  useEffect(() => {
    const w = win();
    if (!w) return;
    const h = hashOf(w);
    if (wantBook && !isBookHash(h)) w.location.hash = "book";
    if (!wantBook && isBookHash(h)) w.location.hash = "/";
  }, [wantBook]);

  const deep = location.state?.hash; // e.g. "service/seed-shops" or "category/farming"
  useEffect(() => {
    const w = win();
    if (w && deep && hashOf(w) !== deep) w.location.hash = deep;
  }, [deep, location.key]);

  // The iframe address is fixed at first render, so switching sections never reloads the page.
  const [src] = useState(() => `${import.meta.env.BASE_URL}vivasayam/index.html#${deep || (wantBook ? "book" : "/")}`);

  const selectedServiceId = typeof bookFor === "string" ? bookFor : bookFor?.serviceId;
  const targetService = (data?.bookingServices || []).find((x) => x.id === selectedServiceId) ||
    (selectedServiceId ? { id: selectedServiceId, en: { title: bookFor?.categoryName || selectedServiceId } } : null);

  return (
    <div className="viv-host">
      <iframe ref={frameRef} className="viv-host__frame" src={src} title={wantBook ? "Book My Slot" : "Vivasayam"} onLoad={onLoad} />
      {bookFor && targetService && (
        <BookSlotDialog
          service={targetService}
          initialProduct={typeof bookFor === "object" && bookFor?.productId ? { id: bookFor.productId, name: bookFor.productName } : null}
          onClose={() => setBookFor(null)}
        />
      )}
    </div>
  );
}

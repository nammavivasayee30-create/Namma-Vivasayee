// "Filter by city" dropdown for the Book My Slot page.
// Your page files stay unchanged: this control is added to the page from the outside after each render
// (the host watches #app-root), and the filtering itself happens in the data handed to window.getData().
import INDIA from "../../data/india-cities.json";

const STYLE_ID = "nvcf-style";
const CSS = `
.nvcf { position: relative; margin: 0 0 clamp(0.9rem, 2.5vw, 1.2rem); font: inherit; color: var(--text-dark, #16241C); }
.nvcf__row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.nvcf__btn { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border-radius: 12px;
  border: 1.5px solid var(--border-color, #E2ECE6); background: #fff; color: inherit; font: inherit; font-weight: 600; font-size: 0.92rem; cursor: pointer;
  box-shadow: 0 1px 2px rgba(22, 36, 28, 0.06); }
.nvcf__btn:hover { border-color: var(--spring-green, #00D26A); }
.nvcf__btn:focus-visible, .nvcf__apply:focus-visible, .nvcf__ghost:focus-visible, .nvcf__chip button:focus-visible { outline: 3px solid var(--yellow-primary, #FFB300); outline-offset: 2px; }
.nvcf__btn svg { flex: none; color: var(--spring-green-dark, #009E4F); }
.nvcf__btn[aria-expanded="true"] .nvcf__chev { transform: rotate(180deg); }
.nvcf__badge { min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px; background: var(--spring-green-dark, #009E4F); color: #fff; font-size: 0.75rem;
  display: inline-flex; align-items: center; justify-content: center; }
.nvcf__chips { display: flex; flex-wrap: wrap; gap: 6px; }
.nvcf__chip { display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 4px 0 12px; border-radius: 16px; background: var(--spring-green-light, #E6FBF1);
  border: 1px solid rgba(0, 158, 79, 0.25); font-size: 0.84rem; font-weight: 600; }
.nvcf__chip button { width: 26px; height: 26px; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; font-size: 1rem; line-height: 1; }
.nvcf__chip button:hover { background: rgba(0, 158, 79, 0.15); }
.nvcf__panel { position: absolute; z-index: 50; top: calc(100% + 6px); left: 0; width: min(440px, 100%); background: #fff; border: 1px solid var(--border-color, #E2ECE6);
  border-radius: 14px; box-shadow: 0 18px 40px rgba(22, 36, 28, 0.18); display: flex; flex-direction: column; max-height: min(520px, 72vh); }
.nvcf__panel[hidden] { display: none; }
.nvcf__search { padding: 12px; border-bottom: 1px solid var(--border-color, #E2ECE6); }
.nvcf__search input { width: 100%; height: 42px; padding: 0 12px; border-radius: 10px; border: 1.5px solid var(--border-color, #E2ECE6); font: inherit; font-size: 0.92rem; }
.nvcf__search input:focus { outline: none; border-color: var(--spring-green, #00D26A); box-shadow: 0 0 0 3px var(--spring-green-glow, rgba(0,210,106,.28)); }
.nvcf__list { overflow-y: auto; padding: 4px 0 8px; overscroll-behavior: contain; }
.nvcf__state { position: sticky; top: 0; background: #F7FAF8; padding: 6px 14px; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-light, #7A9084); font-weight: 700; }
.nvcf__opt { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 4px 14px; cursor: pointer; font-size: 0.92rem; }
.nvcf__opt:hover { background: #F3F8F5; }
.nvcf__opt input { width: 18px; height: 18px; accent-color: var(--spring-green-dark, #009E4F); flex: none; }
.nvcf__name { flex: 1; min-width: 0; }
.nvcf__name small { color: var(--text-light, #7A9084); margin-left: 6px; font-size: 0.8rem; }
.nvcf__n { font-size: 0.75rem; font-weight: 700; color: var(--spring-green-dark, #009E4F); background: var(--spring-green-light, #E6FBF1); border-radius: 10px; padding: 2px 8px; }
.nvcf__none { padding: 18px 14px; color: var(--text-medium, #485E52); font-size: 0.9rem; }
.nvcf__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--border-color, #E2ECE6); }
.nvcf__every { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; font-size: 0.82rem; color: var(--text-medium, #485E52); cursor: pointer; }
.nvcf__every input { width: 16px; height: 16px; accent-color: var(--spring-green-dark, #009E4F); }
.nvcf__count { flex: 1; font-size: 0.82rem; color: var(--text-medium, #485E52); }
.nvcf__ghost, .nvcf__apply { min-height: 40px; padding: 0 16px; border-radius: 10px; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
.nvcf__ghost { background: #fff; border: 1.5px solid var(--border-color, #E2ECE6); color: inherit; }
.nvcf__apply { background: var(--spring-green-dark, #009E4F); border: 0; color: #fff; }
.nvcf__apply:hover { background: #00863f; }
.nvcf__empty { margin-top: 10px; padding: 12px 14px; border-radius: 12px; background: var(--yellow-light, #FFF8E1); border: 1px solid rgba(255, 179, 0, 0.35); font-size: 0.9rem; }
@media (max-width: 520px) { .nvcf__panel { width: 100%; } .nvcf__btn { flex: 1 1 auto; justify-content: flex-start; } .nvcf__btn .nvcf__chev { margin-left: auto; } }
`;

const PIN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const CHEV = '<svg class="nvcf__chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s || "").toLowerCase().normalize("NFC");

/** Keeps only centres in the chosen cities (plus, if wanted, centres that serve every location). */
export function filterByCity(data, filter) {
  if (!data || !filter?.cities?.length) return data;
  const want = new Set(filter.cities);
  const keep = (l) => (l.cities?.length ? l.cities.some((c) => want.has(c)) : filter.everywhere !== false);
  return {
    ...data,
    bookingServices: (data.bookingServices || [])
      .map((s) => ({ ...s, listings: (s.listings || []).filter(keep) }))
      .filter((s) => s.listings.length > 0),
  };
}

/** Number of centres per city in the full (unfiltered) directory. */
export function cityCounts(data) {
  const n = {};
  for (const s of data?.bookingServices || []) for (const l of s.listings || []) for (const c of l.cities || []) n[c] = (n[c] || 0) + 1;
  return n;
}

/**
 * Adds the control to the page if the current view is Book My Slot and it is not there yet.
 * opts: { filter: {cities, everywhere}, counts, lang, t: (key) => string, empty: boolean, onApply(filter) }
 */
export function ensureCityFilter(doc, opts) {
  const root = doc.getElementById("app-root");
  const hash = (doc.defaultView.location.hash || "").slice(1);
  if (!root || !(hash === "book" || hash.startsWith("service/"))) return;
  const header = root.querySelector(".main-content-container > .page-header");
  if (!header || root.querySelector("[data-nv-city-filter]")) return;

  if (!doc.getElementById(STYLE_ID)) {
    const st = doc.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    doc.head.appendChild(st);
  }

  const { t, lang, counts } = opts;
  const applied = { cities: [...(opts.filter.cities || [])], everywhere: opts.filter.everywhere !== false };
  let draft = { cities: new Set(applied.cities), everywhere: applied.everywhere };

  const box = doc.createElement("div");
  box.className = "nvcf";
  box.setAttribute("data-nv-city-filter", "");
  const label = (c) => (lang === "ta" && c.ta ? c.ta : c.name);
  const byName = Object.fromEntries(INDIA.cities.map((c) => [c.name, c]));

  box.innerHTML = `
    <div class="nvcf__row">
      <button type="button" class="nvcf__btn" aria-expanded="false" aria-controls="nvcf-panel">
        ${PIN}<span>${esc(t("cityFilter"))}</span>${applied.cities.length ? `<span class="nvcf__badge">${applied.cities.length}</span>` : ""}${CHEV}
      </button>
      <div class="nvcf__chips">
        ${applied.cities.map((c) => `<span class="nvcf__chip">${esc(byName[c] ? label(byName[c]) : c)}<button type="button" data-remove="${esc(c)}" aria-label="${esc(t("cityRemove"))} ${esc(c)}">×</button></span>`).join("")}
      </div>
    </div>
    <div class="nvcf__panel" id="nvcf-panel" role="dialog" aria-label="${esc(t("cityFilter"))}" hidden>
      <div class="nvcf__search"><input type="search" placeholder="${esc(t("citySearch"))}" aria-label="${esc(t("citySearch"))}" autocomplete="off" /></div>
      <div class="nvcf__list" role="group" aria-label="${esc(t("cityFilter"))}"></div>
      <div class="nvcf__foot">
        <label class="nvcf__every"><input type="checkbox" ${applied.everywhere ? "checked" : ""} /> ${esc(t("cityEverywhere"))}</label>
        <span class="nvcf__count" aria-live="polite"></span>
        <button type="button" class="nvcf__ghost" data-act="clear">${esc(t("cityClear"))}</button>
        <button type="button" class="nvcf__apply" data-act="apply">${esc(t("cityApply"))}</button>
      </div>
    </div>
    ${opts.empty ? `<p class="nvcf__empty" role="status">${esc(t("cityNoCentres"))}</p>` : ""}`;
  header.insertAdjacentElement("afterend", box);

  // One set of page-level listeners at a time (the page re-renders often).
  doc.__nvcfAbort?.abort();
  const ac = new AbortController();
  doc.__nvcfAbort = ac;

  const btn = box.querySelector(".nvcf__btn");
  const panel = box.querySelector(".nvcf__panel");
  const list = box.querySelector(".nvcf__list");
  const search = box.querySelector(".nvcf__search input");
  const count = box.querySelector(".nvcf__count");
  const every = box.querySelector(".nvcf__every input");

  const renderList = () => {
    const q = norm(search.value.trim());
    const groups = new Map();
    for (const c of INDIA.cities) {
      const hay = norm([c.name, ...(c.alt || []), c.ta || "", c.state].join(" "));
      if (q && !hay.includes(q)) continue;
      if (!groups.has(c.state)) groups.set(c.state, []);
      groups.get(c.state).push(c);
    }
    list.innerHTML = groups.size
      ? [...groups].map(([state, cs]) => `
          <div class="nvcf__state">${esc(lang === "ta" && INDIA.stateTa[state] ? INDIA.stateTa[state] : state)}</div>
          ${cs.map((c) => `
            <label class="nvcf__opt">
              <input type="checkbox" value="${esc(c.name)}" ${draft.cities.has(c.name) ? "checked" : ""} />
              <span class="nvcf__name">${esc(label(c))}${lang === "ta" && c.ta ? `<small>${esc(c.name)}</small>` : c.ta ? `<small>${esc(c.ta)}</small>` : ""}</span>
              ${counts[c.name] ? `<span class="nvcf__n" title="${esc(t("cityCentres"))}">${counts[c.name]}</span>` : ""}
            </label>`).join("")}`).join("")
      : `<p class="nvcf__none">${esc(t("cityNoMatch"))}</p>`;
    count.textContent = t("citySelected").replace("{n}", draft.cities.size);
  };

  const isOpen = () => !panel.hidden;
  const open = () => {
    draft = { cities: new Set(applied.cities), everywhere: applied.everywhere };
    every.checked = draft.everywhere;
    search.value = "";
    renderList();
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    search.focus();
  };
  const close = (focusBtn) => {
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (focusBtn) btn.focus();
  };
  const changed = () => draft.everywhere !== applied.everywhere
    || draft.cities.size !== applied.cities.length || applied.cities.some((c) => !draft.cities.has(c));
  const apply = () => {
    close(false);
    if (changed()) opts.onApply({ cities: [...draft.cities], everywhere: draft.everywhere });
  };

  btn.addEventListener("click", () => (isOpen() ? apply() : open()));
  search.addEventListener("input", renderList);
  list.addEventListener("change", (e) => {
    const cb = e.target.closest("input[type=checkbox]");
    if (!cb) return;
    if (cb.checked) draft.cities.add(cb.value); else draft.cities.delete(cb.value);
    count.textContent = t("citySelected").replace("{n}", draft.cities.size);
  });
  every.addEventListener("change", () => { draft.everywhere = every.checked; });
  box.querySelector("[data-act=clear]").addEventListener("click", () => { draft.cities.clear(); renderList(); search.focus(); });
  box.querySelector("[data-act=apply]").addEventListener("click", apply);
  box.querySelector(".nvcf__chips").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-remove]");
    if (b) opts.onApply({ cities: applied.cities.filter((c) => c !== b.dataset.remove), everywhere: applied.everywhere });
  });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(true); } });
  // Clicking anywhere else applies the ticked cities, as a dropdown would.
  doc.addEventListener("pointerdown", (e) => { if (isOpen() && !box.contains(e.target)) apply(); }, { capture: true, signal: ac.signal });
}

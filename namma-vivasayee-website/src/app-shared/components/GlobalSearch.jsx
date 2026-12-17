import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { useVivasayam } from "../api/vivasayam.js";
import { NAV } from "../data/nav.js";
import { useSv } from "../pages/sevai/strings.js";
import { MODULES as SEVAI_MODULES, moduleLabel } from "../pages/sevai/SevaiHub.jsx";
import { schemeText } from "../pages/sevai/Schemes.jsx";
import SCHEMES from "../data/schemes-2026.json";
import { tx } from "../i18n/dict.js";
import { ICalendar, IGrid, IId, ISearch, ISprout, IArrow } from "./Icons.jsx";

// Tamil is searched in every app language (labels shown in English still match Tamil words).
const ta = (en) => tx(en, "ta") || "";
const norm = (s) => String(s || "").toLowerCase().normalize("NFC");

// One search box for the whole app (LinkedIn-style): pages, Uzhavar Sevai tools, farming guides,
// Book My Slot services and schemes. Matches in the chosen language and in English.
export default function GlobalSearch({ id = "gsearch", autoFocus = false, onDone }) {
  const { t, base } = useI18n();
  const S = useSv(base);
  const viv = useVivasayam();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef(null);

  // Everything searchable, each with the words it can be found by (shown language + English).
  const index = useMemo(() => {
    const items = [];
    for (const n of NAV) items.push({ group: "grpPages", icon: n.icon, label: t(n.path === "/" ? "navHome" : n.key), words: `${n.key} ${ta(t(n.path === "/" ? "navHome" : n.key))}`, go: [n.path] });
    for (const m of SEVAI_MODULES) items.push({ group: "grpPages", icon: IGrid, label: moduleLabel(S, t, m.t), sub: moduleLabel(S, t, m.d), words: `${m.t} ${ta(moduleLabel(S, t, m.t))}`, go: [m.to] });
    for (const c of viv?.categories || []) items.push({ group: "grpGuides", icon: ISprout, label: pick(c, base)?.title || c.en?.title || c.title || "", words: `${c.en?.title || c.title || ""} ${c.en?.description || ""} ${pick(c, "ta")?.title || ""}`, go: ["/farming", { state: { hash: `category/${c.id}` } }] });
    for (const s of viv?.bookingServices || []) items.push({ group: "grpServices", icon: ICalendar, label: pick(s, base)?.title || s.en?.title || s.title || "", words: `${s.en?.title || s.title || ""} ${pick(s, "ta")?.title || ""}`, go: ["/book-slot", { state: { hash: `service/${s.id}` } }] });
    for (const sc of SCHEMES.schemes) {
      const st = schemeText(sc, base);
      items.push({ group: "grpSchemes", icon: IId, label: st.title, sub: st.benefit, words: `${sc.en.title} ${sc.category} ${sc.en.summary} ${schemeText(sc, "ta").title}`, go: ["/sevai/schemes"] });
    }
    return items.map((x) => ({ ...x, hay: norm(`${x.label} ${x.sub || ""} ${x.words}`) }));
  }, [viv, base, t, S]);

  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const top = index
      .map((x) => ({ x, score: words.every((w) => x.hay.includes(w)) ? (norm(x.label).startsWith(words[0]) ? 2 : 1) : 0 }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 9)
      .map((r) => r.x);
    // Keep each group together, groups in the order of their best match.
    const order = [...new Set(top.map((x) => x.group))];
    return top.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  }, [q, index]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const choose = (x) => {
    if (!x) return;
    navigate(...x.go);
    setQ(""); setOpen(false); onDone?.();
  };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(results[active]); }
    else if (e.key === "Escape") { setOpen(false); onDone?.(); }
  };

  let lastGroup = "";
  return (
    <div className="gs" ref={box} role="search">
      <label htmlFor={id} className="sr-only">{t("searchShort")}</label>
      <ISearch size={17} className="gs__icon" aria-hidden="true" />
      <input
        id={id} type="search" className="gs__input" placeholder={t("searchPh")} autoComplete="off" autoFocus={autoFocus}
        value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        role="combobox" aria-expanded={open && q.trim() !== ""} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={results[active] ? `${id}-o${active}` : undefined}
      />
      {open && q.trim() !== "" && (
        <div className="gs__panel" id={`${id}-list`} role="listbox">
          {results.length === 0 && <p className="gs__none">{t("searchNone")}</p>}
          {results.map((x, i) => {
            const head = x.group !== lastGroup ? (lastGroup = x.group) : null;
            const Icon = x.icon;
            return (
              <div key={`${x.group}-${x.label}-${i}`}>
                {head && <p className="gs__group">{t(head)}</p>}
                <button type="button" id={`${id}-o${i}`} role="option" aria-selected={i === active} className={`gs__item${i === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)} onClick={() => choose(x)}>
                  <span className="gs__item-icon"><Icon size={17} /></span>
                  <span className="gs__item-text"><strong>{x.label}</strong>{x.sub && <small>{x.sub}</small>}</span>
                  <IArrow size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

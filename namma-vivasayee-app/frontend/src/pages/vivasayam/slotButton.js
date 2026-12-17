// "Request a slot" button for a Book My Slot service page. Like the city filter, it is added to your page from the
// outside after each render (the host watches #app-root); the page's own files are not changed. The form itself is
// a dialog in the app (BookSlotDialog.jsx), so it uses the app's sign-in and language.
const STYLE_ID = "nvsb-style";
const CSS = `
.nvsb { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 0 0 clamp(0.9rem, 2.5vw, 1.2rem); font: inherit; }
.nvsb__btn { display: inline-flex; align-items: center; gap: 8px; min-height: 46px; padding: 0 18px; border-radius: 12px; border: 0; cursor: pointer;
  background: var(--spring-green-dark, #009E4F); color: #fff; font: inherit; font-weight: 700; font-size: 0.95rem; box-shadow: 0 2px 6px rgba(0, 158, 79, 0.25); }
.nvsb__btn:hover { background: #00863f; }
.nvsb__btn:focus-visible { outline: 3px solid var(--yellow-primary, #FFB300); outline-offset: 2px; }
.nvsb__hint { font-size: 0.84rem; color: var(--text-medium, #485E52); }
@media (max-width: 520px) { .nvsb__btn { flex: 1 1 100%; justify-content: center; } }
`;
const CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 14v4M10 16h4"/></svg>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** opts: { label, hint, onClick(serviceId) } */
export function ensureSlotButton(doc, opts) {
  const root = doc.getElementById("app-root");
  const hash = (doc.defaultView.location.hash || "").slice(1);
  if (!root || !hash.startsWith("service/")) return;
  const banner = root.querySelector(".main-content-container > .service-count-banner");
  if (!banner || root.querySelector("[data-nv-slot]")) return;
  if (!doc.getElementById(STYLE_ID)) {
    const st = doc.createElement("style");
    st.id = STYLE_ID;
    st.textContent = CSS;
    doc.head.appendChild(st);
  }
  const serviceId = decodeURIComponent(hash.slice("service/".length));
  const box = doc.createElement("div");
  box.className = "nvsb";
  box.setAttribute("data-nv-slot", "");
  box.innerHTML = `<button type="button" class="nvsb__btn">${CAL}<span>${esc(opts.label)}</span></button><span class="nvsb__hint">${esc(opts.hint)}</span>`;
  box.querySelector("button").addEventListener("click", () => opts.onClick(serviceId));
  banner.insertAdjacentElement("afterend", box);
}

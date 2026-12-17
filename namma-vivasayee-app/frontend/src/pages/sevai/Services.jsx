import { useEffect, useMemo, useRef, useState } from "react";
import { AIdCard, AInsure, AOfficer, APalm, APest, ASack, ASapling, AServices, ASoilTest, ASprout, ATraining, ATractor } from "../../components/AgriIcons.jsx";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { localize, tx } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";
import { requestsAPI } from "../../api/uzhavan.js";
import { canListen, listen } from "../../assistant/voice.js";
import FORMS from "../../data/forms.json";
import { IClose } from "../../components/Icons.jsx";
import { DistrictSelect, SvPage, districtName, photoUrl, shrinkImage } from "./common.jsx";

// e-Sevai: the Uzhavan app's form-based services (registration, bookings, reports, permissions).
// Every form is defined in src/data/forms.json; the server checks the answers against the same definition.

const Svg = ({ children, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const IMic = (p) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></Svg>;
const ICONS = { id: AIdCard, bag: ASack, tractor: ATractor, soil: ASoilTest, sprout: ASprout, bug: APest, shield: AInsure, users: ATraining, user: AOfficer, tree: ASapling, palm: APalm };

export const formById = (id) => FORMS.forms.find((f) => f.id === id);
const STATUS_KEY = { submitted: "stSubmitted", under_review: "stUnderReview", approved: "stApproved", scheduled: "stScheduled", completed: "stCompleted", rejected: "stRejected", withdrawn: "stWithdrawn" };
export const statusLabel = (t, st) => t(STATUS_KEY[st] || "stSubmitted");

export default function Services() {
  const { id } = useParams();
  return id ? <ServiceForm id={id} /> : <ServiceList />;
}

function ServiceList() {
  const { t, base } = useI18n();
  const { signedIn } = useAuth();
  return (
    <SvPage icon={AServices} image="photo-paddy.jpg" title={t("esTitle")} lead={t("esLead")}
      actions={signedIn ? <Link className="btn btn-yellow" to="/sevai/requests">{t("esMine")}</Link> : null}>
      <p className="es-note">{t("esDisclaimer")}</p>
      {FORMS.groups.map((g) => (
        <section key={g.id} className="es-group">
          <h2 className="sv-h3">{localize(g, base).title}</h2>
          <div className="sv-grid es-grid">
            {FORMS.forms.filter((f) => f.group === g.id).map((f) => {
              const I = ICONS[f.icon] || AServices;
              const x = localize(f, base);
              return (
                <Link key={f.id} to={`/sevai/services/${f.id}`} className="sv-card es-card">
                  <span className="es-card__icon"><I /></span>
                  <span className="es-card__text">
                    <strong>{x.title}</strong>
                    <small>{x.desc}</small>
                    {f.uzhavan && <span className="sv-badge">{t("esFromUzhavan")}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </SvPage>
  );
}

function initialValues(form, user) {
  const v = {};
  for (const f of form.fields) {
    if (f.type === "checks") v[f.name] = [];
    else if (f.prefill && user?.[f.prefill]) v[f.name] = user[f.prefill];
    else v[f.name] = "";
  }
  return v;
}

function ServiceForm({ id }) {
  const { t, base } = useI18n();
  const { user, signedIn } = useAuth();
  const navigate = useNavigate();
  const form = formById(id);
  const [values, setValues] = useState(() => (form ? initialValues(form, user) : {}));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(null);
  const [micOk, setMicOk] = useState(false);
  const [listeningFor, setListeningFor] = useState("");
  const stopRef = useRef(null);
  useEffect(() => { canListen().then(setMicOk); return () => stopRef.current?.(); }, []);

  if (!form) return <SvPage icon={AServices} title={t("esTitle")} lead=""><p className="error">404</p></SvPage>;
  const x = localize(form, base);
  const set = (name, v) => { setValues((o) => ({ ...o, [name]: v })); setErrors((e) => ({ ...e, [name]: "" })); };

  const voiceFill = async (f) => {
    if (listeningFor) { stopRef.current?.(); return; }
    try {
      setListeningFor(f.name);
      stopRef.current = await listen(base, {
        onText: (txt) => { if (f.type !== "number") set(f.name, f.type === "textarea" ? txt : txt.slice(0, 200)); },
        onEnd: (txt) => {
          setListeningFor(""); stopRef.current = null;
          if (f.type === "number") { const n = String(txt).replace(/[^\d.]/g, ""); if (n) set(f.name, n); }
          else if (f.type === "tel") set(f.name, String(txt).replace(/\D/g, "").slice(0, 10));
          else if (txt) set(f.name, f.type === "textarea" ? txt : txt.slice(0, 200));
        },
      });
    } catch { setListeningFor(""); }
  };

  const upload = async (f, file) => {
    if (!file) return;
    setUploading(f.name); setErrors((e) => ({ ...e, [f.name]: "" }));
    try {
      const r = await requestsAPI.uploadPhoto(await shrinkImage(file));
      set(f.name, r.url);
    } catch (err) { setErrors((e) => ({ ...e, [f.name]: err.message || t("errUpload") })); } finally { setUploading(""); }
  };

  const validate = () => {
    const e = {};
    for (const f of form.fields) {
      const v = values[f.name];
      const empty = Array.isArray(v) ? v.length === 0 : String(v ?? "").trim() === "";
      if (f.required && empty) { e[f.name] = t("esRequired"); continue; }
      if (empty) continue;
      if (f.type === "tel" && !/^\d{10}$/.test(String(v).trim())) e[f.name] = t("errPhone");
      if (f.type === "number" && (Number.isNaN(Number(v)) || (f.min !== undefined && Number(v) < f.min))) e[f.name] = t("esInvalid");
      if (f.pattern && !new RegExp(f.pattern).test(String(v).trim())) e[f.name] = t("esInvalid");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!signedIn) { navigate("/auth", { state: { from: `/sevai/services/${id}`, gated: true } }); return; }
    if (!validate()) { document.querySelector(".es-form .is-invalid, .es-form [aria-invalid='true']")?.focus(); return; }
    setBusy(true); setServerError("");
    try {
      const body = {};
      for (const f of form.fields) {
        const v = values[f.name];
        if (Array.isArray(v)) body[f.name] = v;
        else if (String(v ?? "").trim() !== "") body[f.name] = f.type === "number" ? Number(v) : String(v).trim();
      }
      const r = await requestsAPI.create(id, body);
      setDone(r.request);
      window.scrollTo(0, 0);
    } catch (err) { setServerError(err.message || t("errServer")); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <SvPage icon={ICONS[form.icon] || AServices} image="photo-paddy.jpg" title={x.title} lead={x.desc}>
        <div className="sv-card es-done" role="status">
          <h2>{t("esSubmitted", { id: done.id })}</h2>
          <p className="sv-muted">{t("esDisclaimer")}</p>
          <div className="sv-actions">
            <Link className="btn btn-green" to="/sevai/requests">{t("esMine")}</Link>
            <Link className="btn btn-outline" to="/sevai/services">{t("esAllServices")}</Link>
          </div>
        </div>
      </SvPage>
    );
  }

  return (
    <SvPage icon={ICONS[form.icon] || AServices} image="photo-paddy.jpg" title={x.title} lead={x.desc}>
      <Link to="/sevai/services" className="sv-back">← {t("esAllServices")}</Link>
      <form className="sv-card es-form stack" onSubmit={submit} noValidate>
        {!signedIn && <p className="es-signin">{t("esSignIn")}</p>}
        {micOk && <p className="es-voice-help"><IMic size={16} /> {t("esVoiceFillHelp")}</p>}
        {form.fields.map((f) => {
          const L = localize(f, base);
          const err = errors[f.name];
          const fid = `es-${f.name}`;
          const voice = micOk && ["text", "textarea", "number", "tel"].includes(f.type);
          const common = { id: fid, "aria-invalid": err ? "true" : undefined, "aria-describedby": L.help ? `${fid}-help` : undefined, className: err ? "is-invalid" : undefined };
          let control;
          if (f.type === "select") {
            control = (
              <select {...common} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}>
                <option value="">{t("esChoose")}</option>
                {f.options.map((o) => <option key={o.v} value={o.v}>{tx(o.en, base)}</option>)}
              </select>
            );
          } else if (f.type === "checks") {
            control = (
              <div className="es-checks" role="group" aria-labelledby={`${fid}-l`}>
                {f.options.map((o) => (
                  <label key={o.v} className="es-check">
                    <input type="checkbox" checked={values[f.name].includes(o.v)}
                      onChange={(e) => set(f.name, e.target.checked ? [...values[f.name], o.v] : values[f.name].filter((v) => v !== o.v))} />
                    <span>{tx(o.en, base)}</span>
                  </label>
                ))}
              </div>
            );
          } else if (f.type === "district") {
            control = <DistrictSelect id={fid} value={values[f.name]} onChange={(v) => set(f.name, v)} allLabel={t("esChoose")} />;
          } else if (f.type === "textarea") {
            control = <textarea {...common} rows={3} maxLength={2000} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
          } else if (f.type === "photo") {
            control = (
              <div className="sv-photos">
                {values[f.name] && <span className="sv-photo"><img src={photoUrl(values[f.name])} alt="" /><button type="button" onClick={() => set(f.name, "")} aria-label={t("vqDelete")}><IClose size={14} /></button></span>}
                <label className={`sv-photo sv-photo--add${uploading === f.name ? " is-busy" : ""}`}>
                  {uploading === f.name ? t("esUploading") : `+ ${values[f.name] ? t("esChangePhoto") : t("esAttach")}`}
                  <input id={fid} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { upload(f, e.target.files?.[0]); e.target.value = ""; }} />
                </label>
              </div>
            );
          } else {
            const type = { number: "number", tel: "tel", date: "date" }[f.type] || "text";
            control = (
              <input {...common} type={type} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}
                inputMode={f.type === "tel" ? "numeric" : f.type === "number" ? "decimal" : undefined}
                maxLength={f.type === "tel" ? 10 : 200} min={f.min} step={f.type === "number" ? "any" : undefined} />
            );
          }
          return (
            <div key={f.name} className="field es-field">
              <span id={`${fid}-l`} className="es-label">
                <label htmlFor={fid}>{L.label}</label>{f.required ? <span className="required-tag"> *</span> : <small> ({t("optional")})</small>}
              </span>
              <div className={voice ? "es-row" : undefined}>
                {control}
                {voice && (
                  <button type="button" className={`es-mic${listeningFor === f.name ? " is-on" : ""}`} onClick={() => voiceFill(f)}
                    aria-pressed={listeningFor === f.name} aria-label={`${t("esVoiceFill")}: ${L.label}`} title={t("esVoiceFill")}><IMic size={18} /></button>
                )}
              </div>
              {L.help && <small id={`${fid}-help`} className="sv-muted">{L.help}</small>}
              {err && <span className="error-text" role="alert">{err}</span>}
            </div>
          );
        })}
        <p className="es-note">{t("esDisclaimer")}</p>
        {serverError && <p className="error" role="alert">{serverError}</p>}
        <button type="submit" className="btn btn-green" disabled={busy || !!uploading}>{signedIn ? t("esSubmit") : t("loginSignup")}</button>
      </form>
    </SvPage>
  );
}

// "My requests": every e-Sevai request with its status and the agri desk's note.
export function MyRequests() {
  const { t, base } = useI18n();
  const { signedIn } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState("");
  const load = () => requestsAPI.mine().then((r) => setList(r.requests || [])).catch((e) => { setError(e.message); setList([]); });
  useEffect(() => { if (signedIn) load(); else navigate("/auth", { state: { from: "/sevai/requests", gated: true } }); }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  const fmt = (d) => new Date(d).toLocaleDateString(localeOf(base), { day: "numeric", month: "short", year: "numeric" });
  const withdraw = async (r) => {
    try { await requestsAPI.withdraw(r.service, r.id); load(); } catch (e) { setError(e.message); }
  };
  return (
    <SvPage icon={AServices} image="photo-paddy.jpg" title={t("esMine")} lead={t("esLead")}
      actions={<Link className="btn btn-yellow" to="/sevai/services">+ {t("esAllServices")}</Link>}>
      {error && <p className="error">{error}</p>}
      {list && list.length === 0 && <div className="empty">{t("esNoRequests")}</div>}
      <ul className="es-requests">
        {(list || []).map((r) => {
          const form = formById(r.service);
          const title = form ? localize(form, base).title : r.service;
          const isOpen = open === r.id;
          return (
            <li key={r.id} className="sv-card es-req">
              <button type="button" className="es-req__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
                <span>
                  <span className="mono">{r.id}</span>
                  <strong>{title}</strong>
                  <small className="sv-muted">{t("esOn")} {fmt(r.created_at)}{r.district ? ` · ${districtName(r.district, base)}` : ""}</small>
                </span>
                <span className={`sv-status sv-status--${r.status}`}>{statusLabel(t, r.status)}</span>
              </button>
              {r.status_note && <p className="es-req__note"><strong>{t("esNote")}:</strong> {r.status_note}</p>}
              {isOpen && form && <RequestDetails form={form} data={r.data} />}
              {isOpen && (r.status === "submitted" || r.status === "under_review") && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => withdraw(r)}>{t("esWithdraw")}</button>
              )}
            </li>
          );
        })}
      </ul>
    </SvPage>
  );
}

export function RequestDetails({ form, data }) {
  const { base } = useI18n();
  const rows = useMemo(() => form.fields.filter((f) => data?.[f.name] !== undefined && data[f.name] !== "" && !(Array.isArray(data[f.name]) && !data[f.name].length)), [form, data]);
  const show = (f, v) => {
    if (f.type === "select") return tx(f.options.find((o) => o.v === v)?.en || v, base);
    if (f.type === "checks") return v.map((x) => tx(f.options.find((o) => o.v === x)?.en || x, base)).join(", ");
    if (f.type === "district") return districtName(v, base);
    if (f.type === "photo") return <img className="es-thumb" src={photoUrl(v)} alt="" />;
    return String(v);
  };
  return (
    <dl className="es-details">
      {rows.map((f) => <div key={f.name}><dt>{localize(f, base).label}</dt><dd>{show(f, data[f.name])}</dd></div>)}
    </dl>
  );
}


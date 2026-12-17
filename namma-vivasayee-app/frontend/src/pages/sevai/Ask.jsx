import { useCallback, useEffect, useState } from "react";
import { AExpert } from "../../components/AgriIcons.jsx";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import { ICheck, IClose, IQuestion, ISearch } from "../../components/Icons.jsx";
import { SvPage, photoUrl, shrinkImage } from "./common.jsx";
import { useSv } from "./strings.js";
import { localeOf } from "../../i18n/langs.js";

const when = (iso, lang) => new Date(iso).toLocaleDateString(localeOf(lang), { day: "numeric", month: "short", year: "numeric" });

function QuestionForm({ initial, onClose, onSaved }) {
  const { base } = useI18n();
  const s = useSv(base);
  const [f, setF] = useState(() => initial ? { crop: initial.crop, title: initial.title, body: initial.body, photo: initial.photo } : { crop: "", title: "", body: "", photo: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try { setF((x) => ({ ...x, photo: "" })); const r = await sevaiAPI.uploadPhoto("question", await shrinkImage(file)); setF((x) => ({ ...x, photo: r.url })); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { const r = await sevaiAPI.saveQuestion(initial?.id, f); onSaved(r.id); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="qf-t" onSubmit={submit}>
        <div className="modal__top">
          <h2 id="qf-t">{initial ? s.edit : s.askQuestion}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.cancel}><IClose /></button>
        </div>
        <label className="field"><span>{s.crop}</span><input id="qf-crop" value={f.crop} onChange={set("crop")} maxLength={40} /></label>
        <label className="field"><span>{s.yourQuestion}</span><input id="qf-title" value={f.title} onChange={set("title")} maxLength={160} required /></label>
        <label className="field"><span>{s.details}</span><textarea id="qf-body" rows={4} value={f.body} onChange={set("body")} maxLength={3000} /></label>
        <div className="field">
          <span>{s.photo}</span>
          <div className="sv-photos">
            {f.photo && <span className="sv-photo"><img src={photoUrl(f.photo)} alt="" /><button type="button" onClick={() => setF((x) => ({ ...x, photo: "" }))} aria-label={s.del}><IClose size={14} /></button></span>}
            {!f.photo && <label className="sv-photo sv-photo--add">+ {s.addPhotos}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} /></label>}
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>{s.cancel}</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{s.save}</button>
        </div>
      </form>
    </div>
  );
}

// Ask an expert — community questions, answers from farmers and the Namma Vivasayee agri desk.
export default function Ask() {
  const { id } = useParams();
  return id ? <QuestionPage id={id} /> : <QuestionList />;
}

function QuestionList() {
  const { base } = useI18n();
  const s = useSv(base);
  const { signedIn } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(false);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => sevaiAPI.questions({ q }).then((r) => alive && setRows(r.questions || [])).catch(() => alive && setRows([])), 200);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);
  return (
    <SvPage icon={AExpert} image="gallery-tribal.jpg" title={s.mAsk} lead={s.mAskD}
      actions={<button type="button" className="btn btn-yellow" onClick={() => (signedIn ? setForm(true) : navigate("/auth", { state: { from: "/sevai/ask", gated: true } }))}>+ {s.askQuestion}</button>}>
      <label className="sv-search sv-search--compact"><ISearch size={16} /><span className="sr-only">{s.search}</span>
        <input id="ask-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={s.search} />
      </label>
      {rows && rows.length === 0 && <div className="empty">{s.noQuestions}</div>}
      <ul className="sv-qlist">
        {(rows || []).map((x) => (
          <li key={x.id}>
            <Link to={`/sevai/ask/${x.id}`} className="sv-card sv-q">
              {x.photo ? <img src={photoUrl(x.photo)} alt="" loading="lazy" /> : <span className="sv-q__icon"><IQuestion size={22} /></span>}
              <span className="sv-q__text">
                <span className="sv-q__meta">{x.crop && <span className="sv-badge">{base === "ta" && x.crop_ta ? x.crop_ta : x.crop}</span>}{x.expert_answered && <span className="sv-badge sv-badge--expert"><ICheck size={12} /> {s.expertAnswered}</span>}</span>
                <strong>{base === "ta" && x.title_ta ? x.title_ta : x.title}</strong>
                <small>{s.askedBy} {x.asked_by} · {when(x.created_at, base)} · {x.answers} {x.answers === 1 ? s.answer1 : s.answers}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {form && <QuestionForm onClose={() => setForm(false)} onSaved={(qid) => navigate(`/sevai/ask/${qid}`)} />}
    </SvPage>
  );
}

function QuestionPage({ id }) {
  const { base } = useI18n();
  const s = useSv(base);
  const { user, signedIn } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const load = useCallback(() => sevaiAPI.question(id).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const post = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try { await sevaiAPI.answer(id, text.trim()); setText(""); load(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const q = data?.question;
  const own = q && user && q.nv_id === user.nvId;

  return (
    <SvPage icon={AExpert} image="gallery-tribal.jpg" title={s.mAsk} lead={s.mAskD}>
      <Link to="/sevai/ask" className="sv-back">← {s.backToQuestions}</Link>
      {error && <p className="error">{error}</p>}
      {q && (
        <article className="sv-card sv-qfull">
          <div className="sv-q__meta">{q.crop && <span className="sv-badge">{base === "ta" && q.crop_ta ? q.crop_ta : q.crop}</span>}</div>
          <h2>{base === "ta" && q.title_ta ? q.title_ta : q.title}</h2>
          <p className="sv-muted sv-small">{s.askedBy} {q.asked_by} · {when(q.created_at, base)}</p>
          {q.body && <p className="sv-qfull__body">{base === "ta" && q.body_ta ? q.body_ta : q.body}</p>}
          {q.photo && <img className="sv-qfull__img" src={photoUrl(q.photo)} alt="" />}
          {own && (
            <div className="sv-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>{s.edit}</button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDel(true)}>{s.del}</button>
            </div>
          )}
        </article>
      )}
      {data && (
        <section className="stack">
          <h3 className="sv-h3">{data.answers.length} {data.answers.length === 1 ? s.answer1 : s.answers}</h3>
          {data.answers.map((a) => (
            <article key={a.id} className={`sv-card sv-answer${a.is_expert ? " is-expert" : ""}`}>
              <div className="sv-answer__who">
                <strong>{a.name}</strong>
                {a.is_expert && <span className="sv-badge sv-badge--expert"><ICheck size={12} /> {s.agriDesk}</span>}
                <small>{when(a.created_at, base)}</small>
              </div>
              <p>{base === "ta" && a.body_ta ? a.body_ta : a.body}</p>
              {user && a.nv_id === user.nvId && (
                <button type="button" className="btn btn-danger btn-sm" onClick={async () => { try { await sevaiAPI.deleteAnswer(a.id); load(); } catch (e) { setError(e.message); } }}>{s.del}</button>
              )}
            </article>
          ))}
          {signedIn ? (
            <form className="sv-card sv-answer-form" onSubmit={post}>
              <label className="field"><span>{s.writeAnswer}</span><textarea id="ans-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} /></label>
              <button type="submit" className="btn btn-green btn-sm" disabled={busy || !text.trim()}>{s.postAnswer}</button>
            </form>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate("/auth", { state: { from: `/sevai/ask/${id}`, gated: true } })}>{s.loginToPost}</button>
          )}
        </section>
      )}
      {editing && <QuestionForm initial={q} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
      {confirmDel && (
        <div className="modal">
          <div className="modal__box" role="alertdialog" aria-modal="true" aria-labelledby="qd-t">
            <h2 id="qd-t">{s.del}</h2>
            <p className="modal__lead">{s.confirmDelete}</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmDel(false)}>{s.cancel}</button>
              <button type="button" className="btn btn-danger" onClick={async () => { try { await sevaiAPI.deleteQuestion(id); navigate("/sevai/ask"); } catch (e) { setError(e.message); setConfirmDel(false); } }}>{s.del}</button>
            </div>
          </div>
        </div>
      )}
    </SvPage>
  );
}

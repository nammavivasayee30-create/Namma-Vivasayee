import { useCallback, useEffect, useState } from "react";
import { adminAPI } from "../api/admin.js";

// Feedback (ratings and messages) and voice questions (listen, reply in writing — the member hears the
// reply with the app's read-aloud in their language).
const LANG = { en: "English", ta: "Tamil", hi: "Hindi", kn: "Kannada", ml: "Malayalam" };

export default function AdminFeedback() {
  const [tab, setTab] = useState("voice");
  return (
    <div className="adm-stack">
      <div className="adm-tabs" role="tablist">
        {[["voice", "Voice questions"], ["feedback", "Feedback"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className="adm-tab" onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "voice" ? <VoiceTab /> : <FeedbackTab />}
    </div>
  );
}

function VoiceTab() {
  const [rows, setRows] = useState([]);
  const [audio, setAudio] = useState({});
  const [replying, setReplying] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => adminAPI.voiceQueries().then((r) => setRows(r.items || [])).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const play = async (id) => { try { const u = await adminAPI.voiceAudio(id); setAudio((a) => ({ ...a, [id]: u })); } catch (e) { setError(e.message || "Could not load the recording"); } };
  return (
    <>
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Ref</th><th>Member</th><th>Language</th><th>Topic</th><th>Recording</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.id}>
                <td className="mono">{q.id}<br /><small>{new Date(q.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small></td>
                <td>{q.name}<br /><small className="mono">{q.nv_id}</small>{q.phone && <><br /><a href={`tel:${q.phone}`}>{q.phone}</a></>}</td>
                <td>{LANG[q.lang] || q.lang}</td>
                <td className="adm-wrap">{q.topic || "—"}</td>
                <td>{audio[q.id] ? <audio controls src={audio[q.id]} /> : <button type="button" className="btn btn-outline btn-sm" onClick={() => play(q.id)}>▶ Play ({q.duration_s || 0}s)</button>}</td>
                <td>{q.status === "answered" ? <span className="adm-pill adm-pill--ok">Answered</span> : <span className="adm-pill">Waiting</span>}{q.reply && <><br /><small className="adm-wrap">{q.reply}</small></>}</td>
                <td className="adm-actions"><button type="button" className="btn btn-green btn-sm" onClick={() => { setReplying(q); setText(q.reply || ""); }}>{q.reply ? "Edit reply" : "Reply"}</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="adm-empty">No voice questions yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {replying && (
        <div className="modal">
          <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="vq-t" onSubmit={async (e) => { e.preventDefault(); try { await adminAPI.replyVoice(replying.id, text); setReplying(null); load(); } catch (err) { setError(err.message); } }}>
            <h2 id="vq-t">Reply to {replying.id}</h2>
            <p className="modal__lead">Write in {LANG[replying.lang] || "the member's language"} where you can — the member can listen to the reply in the app.</p>
            <label className="fld"><span>Reply</span><textarea id="vq-reply" rows={6} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} /></label>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setReplying(null)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={!text.trim()}>Send reply</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function FeedbackTab() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(() => adminAPI.feedback().then((r) => setRows(r.items || [])).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const avg = rows.filter((r) => r.rating).reduce((a, r, _, arr) => a + r.rating / arr.length, 0);
  return (
    <>
      {error && <p className="error">{error}</p>}
      <p className="adm-note">{rows.length} responses{avg ? ` · average rating ${avg.toFixed(1)} / 5` : ""}</p>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>When</th><th>Rating</th><th>About</th><th>Message</th><th>Page</th><th>Member</th><th /></tr></thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.id} className={f.status === "new" ? "adm-row--new" : ""}>
                <td>{new Date(f.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td>
                <td>{f.rating ? `${"★".repeat(f.rating)}${"☆".repeat(5 - f.rating)}` : "—"}</td>
                <td>{f.category}</td>
                <td className="adm-wrap">{f.message || "—"}<br /><small>{LANG[f.lang] || f.lang}</small></td>
                <td className="mono">{f.page}</td>
                <td>{f.name || "Guest"}{f.nv_id && <><br /><small className="mono">{f.nv_id}</small></>}</td>
                <td className="adm-actions">{f.status === "new" && <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await adminAPI.readFeedback(f.id).catch(() => {}); load(); }}>Mark read</button>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="adm-empty">No feedback yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

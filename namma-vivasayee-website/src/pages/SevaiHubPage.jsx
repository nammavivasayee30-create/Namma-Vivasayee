import { useCallback, useEffect, useState } from "react";
import {
  Calculator, CheckCircle2, Edit3, FileText, HelpCircle, Landmark, MessageSquare, Package,
  Plus, Search, ShoppingBag, Trash2, TrendingUp, Users, X
} from "lucide-react";
import { assistantAPI, authAPI, directoryAPI, requestsAPI, sevaiAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LangContext";
import FORMS from "../data/forms.json";
import { DISTRICTS } from "../data/districts";
import { resolveAssetUrl } from "../utils/assets";

const TABS = [
  { id: "market", label: "Buy & Sell", icon: ShoppingBag },
  { id: "prices", label: "Mandi Prices", icon: TrendingUp },
  { id: "stock", label: "Seed & Fertilizer", icon: Package },
  { id: "schemes", label: "Schemes", icon: Landmark },
  { id: "eservice", label: "e-Sevai Forms", icon: FileText },
  { id: "ask", label: "Ask an Expert", icon: HelpCircle },
  { id: "calc", label: "Farm Calculators", icon: Calculator },
  { id: "directory", label: "Agri Directory", icon: Users },
];

const KINDS = [
  { v: "", l: "All Types" },
  { v: "sell", l: "Sell" },
  { v: "buy", l: "Buy / Wanted" },
  { v: "rent_machine", l: "Machines for Rent" },
  { v: "lease_land", l: "Land for Lease" },
  { v: "cattle", l: "Cattle & Livestock" },
];

export default function SevaiHubPage() {
  const { user, signedIn } = useAuth();
  const { pick } = useLang();
  const [tab, setTab] = useState("market");
  const [q, setQ] = useState("");
  const [district, setDistrict] = useState("");
  const [kind, setKind] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Market Post/Edit modal
  const [listingModal, setListingModal] = useState(null);
  // Ask an Expert modal & detail
  const [askModal, setAskModal] = useState(false);
  const [qForm, setQForm] = useState({ crop: "Paddy", title: "", body: "", photo: "" });
  const [openQuestion, setOpenQuestion] = useState(null);
  const [answerText, setAnswerText] = useState("");
  // Schemes applications
  const [myApps, setMyApps] = useState([]);
  const [applyScheme, setApplyScheme] = useState(null);
  const [applyNotes, setApplyNotes] = useState("");
  // e-Sevai form state
  const [activeForm, setActiveForm] = useState(null);
  const [formVals, setFormVals] = useState({});
  const [myReqs, setMyReqs] = useState([]);
  // Calculators
  const [calcKind, setCalcKind] = useState("fertilizer");
  const [calcInput, setCalcInput] = useState({ crop: "paddy", acres: "2", soil: "clay" });
  const [calcResult, setCalcResult] = useState(null);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3500);
  };

  const loadTab = useCallback(() => {
    setErr("");
    if (tab === "calc") return;
    if (tab === "eservice") {
      if (signedIn) requestsAPI.mine().then((r) => setMyReqs(r.requests || [])).catch(() => {});
      return;
    }
    setLoading(true);
    const fn =
      tab === "market"
        ? sevaiAPI.listings(mineOnly ? { mine: 1 } : { q, district, kind }).then((r) => r.listings || [])
        : tab === "prices"
          ? sevaiAPI.prices({ q, district, category: kind }).then((r) => r.prices || [])
          : tab === "stock"
            ? sevaiAPI.stock({ q, district, type: kind }).then((r) => r.stock || [])
            : tab === "schemes"
              ? Promise.all([
                  sevaiAPI.schemes().then((r) => r.schemes || []),
                  signedIn ? sevaiAPI.applications().then((r) => setMyApps(r.applications || [])).catch(() => {}) : Promise.resolve(),
                ]).then(([s]) => s)
              : tab === "ask"
                ? sevaiAPI.questions({ q }).then((r) => r.questions || [])
                : directoryAPI.list({ q, district, kind }).then((r) => r.items || r.directory || []);

    fn.then(setData)
      .catch((e) => setErr(e?.message || "Could not load data"))
      .finally(() => setLoading(false));
  }, [tab, q, district, kind, mineOnly, signedIn]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const saveListing = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const body = {
        ...listingModal,
        price: listingModal.price === "" || listingModal.price === null ? null : Number(listingModal.price),
      };
      await sevaiAPI.saveListing(listingModal.id, body);
      setListingModal(null);
      flash(listingModal.id ? "Listing updated." : "Listing published!");
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not save listing.");
    } finally {
      setBusy(false);
    }
  };

  const toggleListingStatus = async (l, status) => {
    try {
      await sevaiAPI.saveListing(l.id, { ...l, status });
      flash(`Listing marked as ${status}.`);
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not update status.");
    }
  };

  const deleteListing = async (id) => {
    try {
      await sevaiAPI.deleteListing(id);
      flash("Listing deleted.");
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not delete listing.");
    }
  };

  const uploadListingPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const r = await authAPI.upload(file, "listing");
      setListingModal((m) => ({ ...m, photos: [...(m.photos || []), r.url].slice(0, 5) }));
    } catch (e2) {
      setErr(e2?.message || "Photo upload failed");
    } finally {
      setBusy(false);
    }
  };

  const submitQuestion = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await sevaiAPI.saveQuestion(null, qForm);
      setAskModal(false);
      setQForm({ crop: "Paddy", title: "", body: "", photo: "" });
      flash("Question posted to Agri Experts!");
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not post question.");
    } finally {
      setBusy(false);
    }
  };

  const openQuestionDetail = async (id) => {
    try {
      const r = await sevaiAPI.question(id);
      setOpenQuestion(r.question ? { ...r.question, answers: r.answers || [] } : r);
    } catch (e2) {
      setErr(e2?.message || "Could not load answers.");
    }
  };

  const postAnswer = async (e) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setBusy(true);
    try {
      await sevaiAPI.answer(openQuestion.id, answerText.trim());
      setAnswerText("");
      await openQuestionDetail(openQuestion.id);
    } catch (e2) {
      setErr(e2?.message || "Could not post answer.");
    } finally {
      setBusy(false);
    }
  };

  const submitSchemeApply = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await sevaiAPI.apply(applyScheme.id, { notes: applyNotes.trim() });
      setApplyScheme(null);
      setApplyNotes("");
      flash("Scheme application submitted!");
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not submit scheme application.");
    } finally {
      setBusy(false);
    }
  };

  const openForm = (f) => {
    const init = {};
    for (const fld of f.fields) {
      if (fld.type === "checks") init[fld.name] = [];
      else if (fld.prefill && user?.[fld.prefill]) init[fld.name] = user[fld.prefill];
      else init[fld.name] = "";
    }
    setActiveForm(f);
    setFormVals(init);
  };

  const uploadFormPhoto = async (fieldName, file) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await authAPI.upload(file, "form");
      setFormVals((v) => ({ ...v, [fieldName]: r.url }));
    } catch (e2) {
      setErr(e2?.message || "Photo upload failed");
    } finally {
      setBusy(false);
    }
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await requestsAPI.create(activeForm.id, formVals);
      flash("e-Sevai request submitted successfully!");
      setActiveForm(null);
      setFormVals({});
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not submit request.");
    } finally {
      setBusy(false);
    }
  };

  const withdrawReq = async (r) => {
    try {
      await requestsAPI.withdraw(r.service, r.id);
      flash("Request withdrawn.");
      loadTab();
    } catch (e2) {
      setErr(e2?.message || "Could not withdraw request.");
    }
  };

  const runCalc = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const r = await assistantAPI.farmCalc(calcKind, { ...calcInput, acres: Number(calcInput.acres) || 1 });
      setCalcResult(r);
    } catch (e2) {
      setErr(e2?.message || "Calculation failed.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-3xl bg-forest p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-harvest">Uzhavar Sevai Hub</span>
          <h1 className="font-display text-3xl font-extrabold mt-1">Farmer Services, Marketplace &amp; e-Sevai</h1>
          <p className="text-sm text-emerald-100/90 mt-1">
            Full Buy &amp; Sell, Mandi Prices, Input Stock, Government Schemes, e-Sevai Forms, Calculators &amp; Expert Q&amp;A.
          </p>
        </div>
        {tab === "market" && signedIn && (
          <button
            type="button"
            onClick={() => setListingModal({ kind: "sell", category: "", title: "", description: "", price: "", price_unit: "kg", quantity: "", district: "Madurai", village: "", phone: user?.phone || "", photos: [], status: "active" })}
            className="nv-btn-accent shrink-0"
          >
            <Plus className="h-4 w-4" /> Post Buy &amp; Sell Ad
          </button>
        )}
        {tab === "ask" && signedIn && (
          <button type="button" onClick={() => setAskModal(true)} className="nv-btn-accent shrink-0">
            <Plus className="h-4 w-4" /> Ask an Expert
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setQ(""); setDistrict(""); setKind(""); setMineOnly(false); setActiveForm(null); setOpenQuestion(null); }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                tab === t.id ? "bg-forest text-white shadow-sm" : "bg-white border border-emerald-900/15 text-charcoal hover:bg-emerald-50"
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      {["market", "prices", "stock", "ask", "directory"].includes(tab) && (
        <div className="flex flex-wrap items-center gap-3">
          {tab === "market" && signedIn && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setMineOnly(false)} className={`rounded-xl px-3.5 py-2 text-xs font-bold ${!mineOnly ? "bg-forest text-white" : "bg-white border border-emerald-900/15"}`}>Browse All</button>
              <button type="button" onClick={() => setMineOnly(true)} className={`rounded-xl px-3.5 py-2 text-xs font-bold ${mineOnly ? "bg-forest text-white" : "bg-white border border-emerald-900/15"}`}>My Listings</button>
            </div>
          )}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search..." className="nv-input !pl-10" />
          </div>
          {["market", "prices", "stock", "directory"].includes(tab) && !mineOnly && (
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="nv-input !w-auto min-w-[160px]">
              <option value="">All Districts</option>
              {DISTRICTS.map((d) => <option key={d.en} value={d.en}>{d.en}</option>)}
            </select>
          )}
          {tab === "market" && !mineOnly && (
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="nv-input !w-auto min-w-[160px]">
              {KINDS.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}
            </select>
          )}
          {tab === "stock" && (
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="nv-input !w-auto">
              <option value="">All Items</option>
              <option value="seed">Seeds</option>
              <option value="fertilizer">Fertilizers</option>
            </select>
          )}
          {tab === "directory" && (
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="nv-input !w-auto">
              <option value="">All Categories</option>
              <option value="officer">Agri Officers</option>
              <option value="vet">Veterinary</option>
              <option value="fpo">FPOs</option>
              <option value="reservoir">Reservoirs</option>
              <option value="organic">Organic Centres</option>
            </select>
          )}
        </div>
      )}

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-forest flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-emerald-50" />
      ) : tab === "market" ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((l) => {
            const own = user && l.nv_id === user.nvId;
            return (
              <div key={l.id} className="nv-card overflow-hidden flex flex-col">
                <img
                  src={l.photos?.[0] ? resolveAssetUrl(l.photos[0]) : "/media/hd/farming-market-hd.jpg"}
                  alt={l.title}
                  onError={(e) => { e.currentTarget.src = "/media/hd/farming-market-hd.jpg"; }}
                  className="h-44 w-full object-cover bg-emerald-50"
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-harvest/20 px-2.5 py-0.5 text-xs font-bold uppercase text-forest-950">{l.kind?.replace("_", " ")}</span>
                      {l.status !== "active" && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">{l.status}</span>}
                    </div>
                    <h2 className="font-display text-base font-bold text-forest mt-2">{l.title}</h2>
                    <p className="text-lg font-extrabold text-forest mt-1">
                      {l.price ? `₹${l.price}` : "Negotiable"} <span className="text-xs font-normal text-slate-500">{l.price_unit ? `/ ${l.price_unit}` : ""}</span>
                    </p>
                    {l.quantity && <p className="text-xs text-slate-500">Qty: {l.quantity}</p>}
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{l.description}</p>
                  </div>
                  <div className="space-y-2 border-t border-emerald-900/10 pt-2">
                    <p className="text-xs text-slate-500">{l.village ? `${l.village}, ` : ""}{l.district} • {l.phone}</p>
                    {own && (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setListingModal({ ...l, price: l.price ?? "" })} className="nv-btn-outline !px-3 !py-1 !text-xs"><Edit3 className="h-3 w-3" /> Edit</button>
                        <button type="button" onClick={() => toggleListingStatus(l, l.status === "active" ? "sold" : "active")} className="nv-btn-outline !px-3 !py-1 !text-xs">{l.status === "active" ? "Mark Sold" : "Reopen"}</button>
                        <button type="button" onClick={() => deleteListing(l.id)} className="nv-btn-outline !px-3 !py-1 !text-xs !text-red-600 !border-red-200"><Trash2 className="h-3 w-3" /> Delete</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : tab === "prices" ? (
        <div className="nv-card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-emerald-50 text-xs uppercase text-forest">
              <tr><th className="p-3.5">Commodity</th><th className="p-3.5">Market</th><th className="p-3.5">District</th><th className="p-3.5">Min – Max</th><th className="p-3.5">Modal ₹</th></tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/10">
              {data.map((p, idx) => (
                <tr key={p.id || idx}>
                  <td className="p-3.5 font-bold text-forest">{p.en || p.commodity}</td>
                  <td className="p-3.5">{p.market_en || p.market}</td>
                  <td className="p-3.5">{p.district}</td>
                  <td className="p-3.5">₹{p.min_price} – ₹{p.max_price}</td>
                  <td className="p-3.5 font-extrabold text-forest">₹{p.modal_price} / {p.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === "stock" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((s) => (
            <div key={s.id} className="nv-card p-5 space-y-1.5">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold uppercase text-forest">{s.item_type}</span>
              <h2 className="font-display text-base font-bold text-forest">{s.item}</h2>
              <p className="text-xs text-slate-600">{s.outlet} • {s.district}</p>
              <p className="text-sm font-extrabold text-forest pt-1">{s.quantity} {s.unit} available</p>
            </div>
          ))}
        </div>
      ) : tab === "schemes" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {data.map((sc) => {
              const info = pick(sc);
              return (
                <div key={sc.id} className="nv-card p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="rounded-full bg-harvest/20 px-2.5 py-0.5 text-xs font-bold uppercase text-forest-950">{sc.level} • {sc.department}</span>
                    <h2 className="font-display text-lg font-bold text-forest">{info.title}</h2>
                    <p className="text-sm text-slate-600">{info.summary}</p>
                    {info.benefit && <p className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl"><strong>Benefit:</strong> {info.benefit}</p>}
                  </div>
                  {signedIn && (
                    <button type="button" onClick={() => setApplyScheme(sc)} className="nv-btn-primary !py-2 self-start">
                      Apply Now
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {signedIn && myApps.length > 0 && (
            <div className="nv-card p-6">
              <h3 className="font-display text-lg font-bold text-forest mb-3">My Scheme Applications</h3>
              <div className="space-y-2">
                {myApps.map((a) => (
                  <div key={a.id} className="rounded-xl bg-cream/70 border border-emerald-900/10 p-3 flex items-center justify-between text-sm">
                    <span><strong className="font-mono text-xs mr-2">{a.id}</strong>{a.scheme || a.scheme_id}</span>
                    <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold capitalize text-forest">{a.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : tab === "eservice" ? (
        <div className="space-y-8">
          {activeForm ? (
            <form onSubmit={submitForm} className="nv-card p-6 sm:p-8 max-w-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-forest">{pick(activeForm).title}</h2>
                <button type="button" onClick={() => setActiveForm(null)} className="nv-btn-outline !py-1.5">Back</button>
              </div>
              {activeForm.fields.map((fld) => (
                <div key={fld.name}>
                  <label className="nv-label">{pick(fld).label} {fld.required ? "*" : ""}</label>
                  {fld.type === "select" ? (
                    <select required={fld.required} value={formVals[fld.name] || ""} onChange={(e) => setFormVals((v) => ({ ...v, [fld.name]: e.target.value }))} className="nv-input">
                      <option value="">Choose...</option>
                      {fld.options.map((o) => <option key={o.v} value={o.v}>{pick(o).en || o.en || o.v}</option>)}
                    </select>
                  ) : fld.type === "checks" ? (
                    <div className="flex flex-wrap gap-2">
                      {fld.options.map((o) => {
                        const arr = formVals[fld.name] || [];
                        const on = arr.includes(o.v);
                        return (
                          <button
                            key={o.v}
                            type="button"
                            onClick={() => setFormVals((v) => ({ ...v, [fld.name]: on ? arr.filter((x) => x !== o.v) : [...arr, o.v] }))}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${on ? "bg-forest text-white border-forest" : "bg-cream border-emerald-900/15"}`}
                          >
                            {pick(o).en || o.en || o.v}
                          </button>
                        );
                      })}
                    </div>
                  ) : fld.type === "photo" ? (
                    <div className="space-y-2">
                      <input type="file" accept="image/*" onChange={(e) => uploadFormPhoto(fld.name, e.target.files?.[0])} className="nv-input !py-1.5" />
                      {formVals[fld.name] && <img src={resolveAssetUrl(formVals[fld.name])} alt="" className="h-24 rounded-xl object-cover" />}
                    </div>
                  ) : fld.type === "textarea" ? (
                    <textarea rows={3} required={fld.required} value={formVals[fld.name] || ""} onChange={(e) => setFormVals((v) => ({ ...v, [fld.name]: e.target.value }))} className="nv-input" />
                  ) : (
                    <input type={fld.type === "number" ? "number" : fld.type === "date" ? "date" : "text"} required={fld.required} value={formVals[fld.name] || ""} onChange={(e) => setFormVals((v) => ({ ...v, [fld.name]: e.target.value }))} className="nv-input" />
                  )}
                </div>
              ))}
              <button type="submit" disabled={busy} className="nv-btn-primary">{busy ? "Submitting..." : "Submit e-Sevai Request"}</button>
            </form>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FORMS.forms.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => openForm(f)}
                  className="nv-card-hover p-5 text-left flex flex-col justify-between gap-2"
                >
                  <div>
                    <h2 className="font-display text-base font-bold text-forest">{pick(f).title}</h2>
                    <p className="text-xs text-slate-600 mt-1">{pick(f).desc}</p>
                  </div>
                  <span className="text-xs font-bold text-forest mt-2">Open Form</span>
                </button>
              ))}
            </div>
          )}

          {signedIn && myReqs.length > 0 && (
            <div className="nv-card p-6">
              <h3 className="font-display text-lg font-bold text-forest mb-3">My Submitted e-Sevai Requests</h3>
              <div className="space-y-2.5">
                {myReqs.map((r) => (
                  <div key={r.id} className="rounded-xl bg-cream/70 border border-emerald-900/10 p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-mono text-xs text-slate-500 mr-2">{r.id}</span>
                      <strong className="text-forest">{r.service}</strong>
                      {r.status_note && <p className="text-xs text-slate-600 mt-0.5">Note: {r.status_note}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold capitalize text-forest">{r.status}</span>
                      {["submitted", "under_review"].includes(r.status) && (
                        <button type="button" onClick={() => withdrawReq(r)} className="text-xs font-bold text-red-600 hover:underline">Withdraw</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : tab === "ask" ? (
        openQuestion ? (
          <div className="nv-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold text-forest">{openQuestion.crop}</span>
              <button type="button" onClick={() => setOpenQuestion(null)} className="nv-btn-outline !py-1.5">Back to Questions</button>
            </div>
            <h2 className="font-display text-2xl font-bold text-forest">{openQuestion.title}</h2>
            <p className="text-sm text-slate-700">{openQuestion.body}</p>
            <div className="border-t border-emerald-900/10 pt-4 space-y-3">
              <h3 className="font-display text-base font-bold text-forest">Answers ({(openQuestion.answers || []).length})</h3>
              {(openQuestion.answers || []).map((a) => (
                <div key={a.id} className={`rounded-xl p-4 border ${a.is_expert ? "bg-emerald-50/70 border-emerald-200" : "bg-cream/60 border-emerald-900/10"}`}>
                  <p className="text-xs font-bold text-forest">{a.name} {a.is_expert && "• Verified Expert"}</p>
                  <p className="text-sm text-slate-700 mt-1">{a.body}</p>
                </div>
              ))}
              {signedIn && (
                <form onSubmit={postAnswer} className="flex gap-2 pt-2">
                  <input type="text" required value={answerText} onChange={(e) => setAnswerText(e.target.value)} placeholder="Write your answer..." className="nv-input" />
                  <button type="submit" disabled={busy} className="nv-btn-primary shrink-0">Reply</button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {data.map((qItem) => (
              <div key={qItem.id} className="nv-card p-5 flex flex-col justify-between gap-3">
                <div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-forest">{qItem.crop}</span>
                  <h2 className="font-display text-base font-bold text-forest mt-2">{qItem.title}</h2>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{qItem.body}</p>
                </div>
                <button type="button" onClick={() => openQuestionDetail(qItem.id)} className="nv-btn-outline !py-2 self-start">
                  <MessageSquare className="h-4 w-4" /> View Answers ({qItem.answers || 0})
                </button>
              </div>
            ))}
          </div>
        )
      ) : tab === "calc" ? (
        <div className="nv-card p-6 max-w-2xl space-y-4">
          <h2 className="font-display text-xl font-bold text-forest">Smart Farm Calculators</h2>
          <form onSubmit={runCalc} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="nv-label">Calculator</label>
                <select value={calcKind} onChange={(e) => setCalcKind(e.target.value)} className="nv-input">
                  <option value="fertilizer">Fertilizer Dose</option>
                  <option value="irrigation">Irrigation Schedule</option>
                  <option value="crop-plan">Crop Plan</option>
                </select>
              </div>
              <div>
                <label className="nv-label">Crop</label>
                <input type="text" value={calcInput.crop} onChange={(e) => setCalcInput((c) => ({ ...c, crop: e.target.value }))} className="nv-input" />
              </div>
              <div>
                <label className="nv-label">Acres</label>
                <input type="number" min="0.5" step="0.5" value={calcInput.acres} onChange={(e) => setCalcInput((c) => ({ ...c, acres: e.target.value }))} className="nv-input" />
              </div>
            </div>
            <button type="submit" className="nv-btn-primary">Calculate</button>
          </form>
          {calcResult && (
            <pre className="rounded-xl bg-emerald-50 p-4 text-xs text-forest overflow-x-auto">{JSON.stringify(calcResult, null, 2)}</pre>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((d, idx) => (
            <div key={d.id || idx} className="nv-card p-5 space-y-1.5">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold uppercase text-forest">{d.kind}</span>
              <h2 className="font-display text-base font-bold text-forest">{d.data?.name || d.name}</h2>
              <p className="text-xs text-slate-600">{d.district} • {d.data?.place}</p>
              {d.data?.phone && <p className="text-xs font-semibold text-forest">{d.data.phone}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Post / Edit Buy & Sell Modal */}
      {listingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveListing} className="nv-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest">{listingModal.id ? "Edit Listing" : "Post Buy & Sell Ad"}</h2>
              <button type="button" onClick={() => setListingModal(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="nv-label">Type</label>
                <select value={listingModal.kind} onChange={(e) => setListingModal((m) => ({ ...m, kind: e.target.value }))} className="nv-input">
                  {KINDS.filter((k) => k.v).map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}
                </select>
              </div>
              <div>
                <label className="nv-label">District *</label>
                <select value={listingModal.district} onChange={(e) => setListingModal((m) => ({ ...m, district: e.target.value }))} className="nv-input">
                  {DISTRICTS.map((d) => <option key={d.en} value={d.en}>{d.en}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="nv-label">Title *</label>
                <input type="text" required value={listingModal.title} onChange={(e) => setListingModal((m) => ({ ...m, title: e.target.value }))} className="nv-input" />
              </div>
              <div>
                <label className="nv-label">Price (₹)</label>
                <input type="number" min="0" value={listingModal.price} onChange={(e) => setListingModal((m) => ({ ...m, price: e.target.value }))} className="nv-input" />
              </div>
              <div>
                <label className="nv-label">Price Unit</label>
                <input type="text" value={listingModal.price_unit} onChange={(e) => setListingModal((m) => ({ ...m, price_unit: e.target.value }))} className="nv-input" placeholder="kg / hour / bag" />
              </div>
              <div>
                <label className="nv-label">Quantity</label>
                <input type="text" value={listingModal.quantity} onChange={(e) => setListingModal((m) => ({ ...m, quantity: e.target.value }))} className="nv-input" />
              </div>
              <div>
                <label className="nv-label">Phone (10 digits) *</label>
                <input type="tel" maxLength={10} required value={listingModal.phone} onChange={(e) => setListingModal((m) => ({ ...m, phone: e.target.value.replace(/\D/g, "") }))} className="nv-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="nv-label">Description</label>
                <textarea rows={2} value={listingModal.description} onChange={(e) => setListingModal((m) => ({ ...m, description: e.target.value }))} className="nv-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="nv-label">Upload Photo</label>
                <input type="file" accept="image/*" onChange={uploadListingPhoto} className="nv-input !py-1.5" />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="nv-btn-primary">{busy ? "Saving..." : "Save Listing"}</button>
              <button type="button" onClick={() => setListingModal(null)} className="nv-btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Ask Expert Modal */}
      {askModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submitQuestion} className="nv-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest">Ask an Agri Expert</h2>
              <button type="button" onClick={() => setAskModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <div>
              <label className="nv-label">Crop *</label>
              <input type="text" required value={qForm.crop} onChange={(e) => setQForm((f) => ({ ...f, crop: e.target.value }))} className="nv-input" />
            </div>
            <div>
              <label className="nv-label">Question Title *</label>
              <input type="text" required value={qForm.title} onChange={(e) => setQForm((f) => ({ ...f, title: e.target.value }))} className="nv-input" />
            </div>
            <div>
              <label className="nv-label">Details *</label>
              <textarea rows={3} required value={qForm.body} onChange={(e) => setQForm((f) => ({ ...f, body: e.target.value }))} className="nv-input" />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="nv-btn-primary">{busy ? "Posting..." : "Post Question"}</button>
              <button type="button" onClick={() => setAskModal(false)} className="nv-btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Apply Scheme Modal */}
      {applyScheme && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submitSchemeApply} className="nv-card w-full max-w-md p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-forest">Apply: {pick(applyScheme).title}</h2>
            <div>
              <label className="nv-label">Notes / Land &amp; Crop Details</label>
              <textarea rows={3} value={applyNotes} onChange={(e) => setApplyNotes(e.target.value)} className="nv-input" placeholder="Optional details for verification..." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="nv-btn-primary">{busy ? "Submitting..." : "Confirm Application"}</button>
              <button type="button" onClick={() => setApplyScheme(null)} className="nv-btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

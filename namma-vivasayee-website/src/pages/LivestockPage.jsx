import { useCallback, useEffect, useState } from "react";
import { Edit3, PawPrint, Plus, Syringe, Trash2, X } from "lucide-react";
import { animalsAPI } from "../services/api";

export default function LivestockPage() {
  const [animals, setAnimals] = useState([]);
  const [modal, setModal] = useState(null);
  const [vacModal, setVacModal] = useState(null);
  const [vacForm, setVacForm] = useState({ vaccine: "", given_on: "", next_due: "", notes: "" });
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    animalsAPI.list().then((r) => setAnimals(r.animals || [])).catch((e) => setErr(e?.message || ""));
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await animalsAPI.save(modal.id, { ...modal, age_months: modal.age_months ? Number(modal.age_months) : null });
      setModal(null);
      load();
    } catch (e2) {
      setErr(e2?.message || "Could not save animal");
    }
  };

  const addVac = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await animalsAPI.vaccinate(vacModal.id, vacForm);
      setVacModal(null);
      setVacForm({ vaccine: "", given_on: "", next_due: "", notes: "" });
      load();
    } catch (e2) {
      setErr(e2?.message || "Could not add vaccination");
    }
  };

  const remove = async (id) => {
    await animalsAPI.remove(id).catch(() => {});
    load();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest flex items-center gap-2">
            <PawPrint className="h-7 w-7 text-harvest" /> Livestock Register
          </h1>
          <p className="text-sm text-slate-600 mt-1">Track cattle, goats, poultry, breeds, and vaccination history.</p>
        </div>
        <button type="button" onClick={() => setModal({ name: "", species: "cow", breed: "", tag_no: "", age_months: "", notes: "" })} className="nv-btn-primary">
          <Plus className="h-4 w-4" /> Add Animal
        </button>
      </div>

      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {animals.length === 0 ? (
        <div className="nv-card p-10 text-center text-sm text-slate-500">No livestock registered yet.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {animals.map((a) => (
            <div key={a.id} className="nv-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold uppercase text-forest">{a.species}</span>
                    <h2 className="font-display text-lg font-bold text-forest mt-1">{a.name}</h2>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setModal({ ...a, age_months: a.age_months ?? "" })} className="text-forest hover:text-emerald-700"><Edit3 className="h-4 w-4" /></button>
                    <button type="button" onClick={() => remove(a.id)} className="text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                {a.breed && <p className="text-xs text-slate-600">Breed: <strong>{a.breed}</strong></p>}
                {a.tag_no && <p className="text-xs text-slate-600">Tag: <span className="font-mono">{a.tag_no}</span></p>}
              </div>
              <div className="pt-2 border-t border-emerald-900/10 flex items-center justify-between">
                <span className="text-xs text-emerald-700 flex items-center gap-1">
                  <Syringe className="h-3.5 w-3.5" /> {(a.vaccinations || []).length} Vaccinations
                </span>
                <button type="button" onClick={() => setVacModal(a)} className="text-xs font-bold text-forest hover:underline">+ Add Vaccine</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={save} className="nv-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-forest">{modal.id ? "Edit Animal" : "Add Animal"}</h2>
              <button type="button" onClick={() => setModal(null)}><X className="h-5 w-5" /></button>
            </div>
            <div><label className="nv-label">Name / Label *</label><input type="text" required value={modal.name} onChange={(e) => setModal((f) => ({ ...f, name: e.target.value }))} className="nv-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="nv-label">Species</label><select value={modal.species} onChange={(e) => setModal((f) => ({ ...f, species: e.target.value }))} className="nv-input"><option value="cow">Cow</option><option value="buffalo">Buffalo</option><option value="goat">Goat</option><option value="sheep">Sheep</option><option value="poultry">Poultry</option></select></div>
              <div><label className="nv-label">Breed</label><input type="text" value={modal.breed || ""} onChange={(e) => setModal((f) => ({ ...f, breed: e.target.value }))} className="nv-input" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="nv-label">Tag No</label><input type="text" value={modal.tag_no || ""} onChange={(e) => setModal((f) => ({ ...f, tag_no: e.target.value }))} className="nv-input" /></div>
              <div><label className="nv-label">Age (months)</label><input type="number" min="0" value={modal.age_months ?? ""} onChange={(e) => setModal((f) => ({ ...f, age_months: e.target.value }))} className="nv-input" /></div>
            </div>
            <div className="flex gap-3"><button type="submit" className="nv-btn-primary">Save</button><button type="button" onClick={() => setModal(null)} className="nv-btn-outline">Cancel</button></div>
          </form>
        </div>
      )}

      {vacModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={addVac} className="nv-card w-full max-w-md p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-forest">Add Vaccination — {vacModal.name}</h2>
            <div><label className="nv-label">Vaccine Name *</label><input type="text" required value={vacForm.vaccine} onChange={(e) => setVacForm((v) => ({ ...v, vaccine: e.target.value }))} className="nv-input" placeholder="e.g. FMD" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="nv-label">Given On *</label><input type="date" required value={vacForm.given_on} onChange={(e) => setVacForm((v) => ({ ...v, given_on: e.target.value }))} className="nv-input" /></div>
              <div><label className="nv-label">Next Due</label><input type="date" value={vacForm.next_due} onChange={(e) => setVacForm((v) => ({ ...v, next_due: e.target.value }))} className="nv-input" /></div>
            </div>
            <div className="flex gap-3"><button type="submit" className="nv-btn-primary">Save Vaccine</button><button type="button" onClick={() => setVacModal(null)} className="nv-btn-outline">Cancel</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

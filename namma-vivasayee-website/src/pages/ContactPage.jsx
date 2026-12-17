import { useState } from "react";
import { Facebook, Instagram, Mail, Phone, Send, Youtube } from "lucide-react";
import { contactAPI } from "../services/api";
import SecurityCodeField, { useSecurityCode } from "../components/SecurityCodeField";

const SOCIALS = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/namma_vivasayee_?dlrf=dmg0YWsxdmR3dm5k",
    icon: Instagram,
    tone: "bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100",
  },
  {
    name: "YouTube",
    href: "https://youtube.com/@nammavivasayee-s6z",
    icon: Youtube,
    tone: "bg-red-50 text-red-700 border-red-200 hover:bg-red-100",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/share/1KRmExGGTZ/",
    icon: Facebook,
    tone: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
  },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", topic: "General Enquiry", message: "" });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const sc = useSecurityCode();
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setStatus("");
    try {
      await contactAPI.send({ ...form, ...sc.payload() });
      sc.reload();
      setStatus("Thank you! Your message has been sent to our support team.");
      setForm({ name: "", email: "", phone: "", topic: "General Enquiry", message: "" });
    } catch (e2) {
      if (e2?.code === "captcha") sc.reload();
      setErr(e2?.message || "Could not send your message.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest">Contact Support</h1>
          <p className="text-sm text-slate-600 mt-1">
            Have questions about slot bookings, farmer verification, or e-Sevai? Reach out to our team.
          </p>
        </div>

        <div className="nv-card p-6 space-y-4 text-sm">
          <a href="tel:+918148402208" className="flex items-center gap-3 text-charcoal hover:text-forest transition">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-forest">
              <Phone className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Call Us</p>
              <p className="font-bold">+91 81484 02208</p>
            </div>
          </a>

          <a href="mailto:nammavivasayee30@gmail.com" className="flex items-center gap-3 text-charcoal hover:text-forest transition">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-forest">
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Email Us</p>
              <p className="font-bold break-all">nammavivasayee30@gmail.com</p>
            </div>
          </a>

          <div className="pt-3 border-t border-emerald-900/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">Follow Namma Vivasayee</p>
            <div className="flex flex-wrap gap-2.5">
              {SOCIALS.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${s.tone}`}
                  >
                    <Icon className="h-4 w-4" /> {s.name}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="lg:col-span-7 nv-card p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-xl font-bold text-forest">Send an Enquiry</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="nv-label">Name *</label>
            <input type="text" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="nv-input" />
          </div>
          <div>
            <label className="nv-label">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="nv-input" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="nv-label">Phone</label>
            <input type="tel" maxLength={10} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, "") }))} className="nv-input" />
          </div>
          <div>
            <label className="nv-label">Topic</label>
            <input type="text" value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))} className="nv-input" />
          </div>
        </div>
        <div>
          <label className="nv-label">Message *</label>
          <textarea rows={4} required value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} className="nv-input" />
        </div>
        <SecurityCodeField sc={sc} id="contact-code" />
        {err && <p className="text-sm text-red-600">{err}</p>}
        {status && <p className="text-sm font-semibold text-forest">{status}</p>}
        <button type="submit" disabled={busy} className="nv-btn-primary">
          <Send className="h-4 w-4" /> {busy ? "Sending..." : "Send Message"}
        </button>
      </form>
    </div>
  );
}

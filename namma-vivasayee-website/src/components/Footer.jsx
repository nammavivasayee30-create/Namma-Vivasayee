import { useState } from "react";
import { Link } from "react-router-dom";
import { Facebook, Instagram, Mail, Phone, Send, Youtube } from "lucide-react";
import { contactAPI } from "../services/api";
import "../styles/field.css";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setStatus("");
    try {
      await contactAPI.newsletter(email.trim());
      setStatus("Subscribed! You will receive weekly agri alerts.");
      setEmail("");
    } catch (err) {
      setStatus(err?.message || "Could not subscribe right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="mt-16 text-emerald-100">
      {/* Paddy growing along the top edge, then the soil-dark footer */}
      <div className="footer-paddy" aria-hidden="true" />
      <div className="bg-paddy-deep">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Namma Vivasayee" className="h-11 w-11 rounded-xl border-2 border-harvest bg-white object-contain" />
              <div>
                <h3 className="font-display text-lg font-bold text-white">Namma Vivasayee</h3>
                <p className="text-xs text-emerald-300">Empowering Farmers, Growing Tomorrow</p>
              </div>
            </div>
            <p className="text-sm text-emerald-200/80 leading-relaxed">
              A complete digital agricultural ecosystem connecting farmers with machinery rental, soil testing, certified seeds, mandi prices, e-Sevai schemes, and AI-guided agronomy.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-display text-lg font-bold text-harvest mb-3">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/services" className="hover:text-white transition">14 Service Categories</Link></li>
              <li><Link to="/book-slot" className="hover:text-white transition">Book My Slot</Link></li>
              <li><Link to="/farming" className="hover:text-white transition">Farming & Crop Guides</Link></li>
              <li><Link to="/sevai" className="hover:text-white transition">Uzhavar Sevai & Mandi</Link></li>
              <li><Link to="/trending" className="hover:text-white transition">Trending Vivasayee</Link></li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div>
            <h4 className="font-display text-lg font-bold text-harvest mb-3">Contact</h4>
            <ul className="space-y-3 text-sm text-emerald-200/90">
              <li>
                <a href="tel:+918148402208" className="flex items-center gap-2.5 hover:text-white transition">
                  <Phone className="h-4 w-4 text-harvest shrink-0" />
                  <span>+91 81484 02208</span>
                </a>
              </li>
              <li>
                <a href="mailto:nammavivasayee30@gmail.com" className="flex items-center gap-2.5 hover:text-white transition">
                  <Mail className="h-4 w-4 text-harvest shrink-0" />
                  <span className="break-all">nammavivasayee30@gmail.com</span>
                </a>
              </li>
              <li className="flex items-center gap-3 pt-1">
                <a href="https://www.instagram.com/namma_vivasayee_?dlrf=dmg0YWsxdmR3dm5k" target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-lg bg-forest-900 p-2 text-emerald-200 hover:bg-harvest hover:text-forest-950 transition">
                  <Instagram className="h-4 w-4" />
                </a>
                <a href="https://youtube.com/@nammavivasayee-s6z" target="_blank" rel="noreferrer" aria-label="YouTube" className="rounded-lg bg-forest-900 p-2 text-emerald-200 hover:bg-harvest hover:text-forest-950 transition">
                  <Youtube className="h-4 w-4" />
                </a>
                <a href="https://www.facebook.com/share/1KRmExGGTZ/" target="_blank" rel="noreferrer" aria-label="Facebook" className="rounded-lg bg-forest-900 p-2 text-emerald-200 hover:bg-harvest hover:text-forest-950 transition">
                  <Facebook className="h-4 w-4" />
                </a>
              </li>
              <li className="pt-1">
                <Link to="/contact" className="text-harvest font-semibold hover:underline">Send an Enquiry</Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-display text-lg font-bold text-harvest mb-3">Agri Alerts</h4>
            <p className="text-sm text-emerald-200/80 mb-3">
              Get weekly mandi updates, weather advisories, and scheme deadlines.
            </p>
            <form onSubmit={subscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-xl border border-emerald-700 bg-forest-900 px-3 py-2 text-sm text-white placeholder:text-emerald-400 focus:border-harvest focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-harvest px-3.5 py-2 text-forest-950 font-bold hover:brightness-95 transition shrink-0"
                aria-label="Subscribe"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            {status && <p className="mt-2 text-xs text-emerald-200">{status}</p>}
          </div>
        </div>

        <div className="mt-10 border-t border-emerald-800/70 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-300/80">
          <p>© {new Date().getFullYear()} Namma Vivasayee. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/promotions" className="hover:text-white">Promotions</Link>
            <Link to="/news" className="hover:text-white">Agri News</Link>
            <Link to="/contact" className="hover:text-white">Help Desk</Link>
          </div>
        </div>
      </div>
      </div>
    </footer>
  );
}

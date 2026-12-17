import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BookOpen, CalendarCheck, Flame, IndianRupee, Landmark, Phone, Sprout, Store, Tractor, Wheat,
} from "lucide-react";
import { useVivasayam } from "../hooks/useVivasayam";
import { useLang } from "../context/LangContext";
import { useAuth } from "../context/AuthContext";
import { trendingAPI } from "../services/api";
import { categoryImageUrl, resolveAssetUrl } from "../utils/assets";
import { WebKural, WebMarquee } from "../components/AppHighlights";
import FieldLandscape from "../components/FieldLandscape";
import "../styles/field.css";

// The four things farmers come for most, as big tap targets right under the fields.
const QUICK = [
  { to: "/book-slot", icon: Tractor, title: "Book a machine", sub: "Tractors, drones, harvesters" },
  { to: "/sevai/prices", icon: IndianRupee, title: "Today's mandi prices", sub: "Crop rates at the mandis" },
  { to: "/sevai", icon: Landmark, title: "Uzhavar Sevai", sub: "Schemes, e-Sevai, expert help" },
  { to: "/sevai/directory", icon: Phone, title: "Call an agri officer", sub: "Officers, vets, FPOs" },
];

// A real sequence, so it is numbered: from joining to getting the work done in the field.
const STEPS = [
  { icon: Sprout, title: "Create your free account", desc: "Sign up as a farmer, manufacturer, agri entrepreneur or visitor. A one-time code to your email confirms it's you." },
  { icon: Wheat, title: "Find what you need", desc: "Compare machine and lab rates across 14 categories, or check mandi prices, schemes and the agri directory." },
  { icon: CalendarCheck, title: "Book and follow it", desc: "Pick a date and time. You'll see when it's approved, and every booking stays on your dashboard." },
];

const OFFERS = [
  "Book machines, labs, cold storage and seed centres from local providers, with the rate shown before you book",
  "Sell produce, rent out machines or lease land on the buy & sell market",
  "Mandi prices, government schemes and e-Sevai applications in one place",
  "A livestock register with vaccination records, and answers from experts",
];

function FromTheFields() {
  const { signedIn } = useAuth();
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    if (!signedIn) return;
    trendingAPI
      .list()
      .then((r) => setPosts((r.posts || []).filter((p) => !p.status || p.status === "accepted").slice(0, 3)))
      .catch(() => {});
  }, [signedIn]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-forest sm:text-4xl">From the fields</h2>
          <p className="mt-1 max-w-xl text-slate-600">Videos and photos farmers share on Trending Vivasayee. Every post is checked by our team before it appears.</p>
        </div>
        <Link to="/trending" className="nv-btn-outline shrink-0">
          <Flame className="h-4 w-4" /> Open Trending Vivasayee
        </Link>
      </div>

      {signedIn && posts.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-3">
          {posts.map((p) => {
            const m = (p.media || [])[0];
            return (
              <Link key={p.key} to="/trending" className="group overflow-hidden rounded-[22px] bg-white ring-1 ring-emerald-900/10 transition hover:ring-forest/30">
                <div className="aspect-[4/3] overflow-hidden bg-emerald-50">
                  {m && m.kind === "video" ? (
                    <video src={resolveAssetUrl(m.src)} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  ) : m ? (
                    <img src={resolveAssetUrl(m.src)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                  ) : null}
                </div>
                <div className="p-4">
                  <p className="text-sm font-semibold text-emerald-800">{p.name}</p>
                  <p className="font-display text-lg font-bold leading-snug text-forest line-clamp-2">{p.title}</p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[22px] bg-white ring-1 ring-emerald-900/10 p-8 sm:flex sm:items-center sm:justify-between gap-6">
          <p className="max-w-xl text-slate-700">
            {signedIn ? "No posts yet. Share a video of your field work and it will appear here once it's approved." : "Sign in to see what farmers near you are growing, fixing and harvesting this week."}
          </p>
          <Link to={signedIn ? "/trending" : "/login"} className="nv-btn-primary mt-4 sm:mt-0 shrink-0">
            {signedIn ? "Share a post" : "Sign in"}
          </Link>
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const { data } = useVivasayam();
  const { pick } = useLang();
  const { signedIn } = useAuth();
  const categories = (data?.bookingServices || []).slice(0, 6);

  return (
    <div>
      {/* ── Hero: terraced paddy fields at sunrise ── */}
      <section className="hero-dawn relative overflow-hidden">
        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="max-w-3xl">
            <h1 className="hero-title font-display font-extrabold text-forest">
              <span className="hero-line notranslate" translate="no" lang="ta" style={{ animationDelay: "0.35s" }}>நம்ம விவசாயி</span>
              <span className="hero-line mt-3 block font-sans text-xl font-medium leading-snug text-emerald-900/85 sm:text-2xl" style={{ animationDelay: "0.55s" }}>
                Book farm machines, check today's mandi prices and get help from agri officers, all in one place.
              </span>
            </h1>
            <div className="hero-line mt-7 flex flex-wrap gap-3" style={{ animationDelay: "0.75s" }}>
              <Link to={signedIn ? "/dashboard" : "/register"} className="nv-btn-primary !rounded-full !px-6 !py-3 !text-base">
                {signedIn ? "Open my dashboard" : "Create a free account"} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/book-slot" className="inline-flex items-center gap-2 rounded-full bg-white/80 px-6 py-3 text-base font-semibold text-forest ring-1 ring-forest/20 backdrop-blur transition hover:bg-white">
                <Tractor className="h-4 w-4" /> Book a machine
              </Link>
            </div>
          </div>
        </div>
        <div className="relative -mt-6 h-[260px] sm:h-[330px] lg:-mt-24 lg:h-[420px]" aria-hidden="false">
          <FieldLandscape />
        </div>
      </section>

      {/* ── Quick tasks: one strip on the field's edge ── */}
      <section className="relative z-10 -mt-px bg-paddy-deep">
        <div className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
          {QUICK.map((q, i) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.to}
                to={q.to}
                className={`group flex flex-col items-start gap-2.5 px-4 py-5 text-white transition hover:bg-white/5 sm:flex-row sm:items-center sm:gap-3.5 sm:px-7 ${
                  i % 2 === 0 ? "border-r border-white/10" : "lg:border-r lg:border-white/10"
                } ${i < 2 ? "border-b border-white/10 lg:border-b-0" : ""} ${i === 3 ? "lg:border-r-0" : ""}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-harvest text-forest-950 transition group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-display text-base font-bold leading-tight sm:text-lg">{q.title}</span>
                  <span className="block text-sm text-emerald-100/75">{q.sub}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Thirukkural of the day and the photo marquee, as in the app ── */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 grid gap-8">
        <WebKural />
        <WebMarquee />
      </section>

      {/* ── Services, laid out like crop rows ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-forest sm:text-4xl">Book a service</h2>
            <p className="mt-1 max-w-xl text-slate-600">Rates are shown before you book. Pick a category to see the machines, labs and centres near you.</p>
          </div>
          <Link to="/services" className="nv-btn-outline shrink-0">
            All 14 categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <ul className="grid gap-x-12 lg:grid-cols-2">
          {(categories.length ? categories : Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, skeleton: true }))).map((c) => {
            if (c.skeleton) return <li key={c.id} className="h-24 animate-pulse rounded-2xl bg-emerald-50/70 my-2" />;
            const info = pick(c);
            return (
              <li key={c.id}>
                <Link to={`/book-slot/${c.id}`} className="group flex items-center gap-5 rounded-2xl py-4 pr-2 transition hover:bg-white/70">
                  <img src={categoryImageUrl(c)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-white sm:h-20 sm:w-20 transition duration-300 group-hover:rotate-3 group-hover:scale-105" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xl font-bold text-forest">{info.title || c.id}</span>
                    <span className="mt-0.5 block text-sm text-slate-600 line-clamp-2">{info.description}</span>
                  </span>
                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block font-display text-2xl font-extrabold text-paddy-near">{(c.services || []).length}</span>
                    <span className="block text-xs text-slate-500">services</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-forest/50 transition group-hover:translate-x-1 group-hover:text-forest" />
                </Link>
                <div className="furrow" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── How it works: seed → sprout → harvest ── */}
      <section className="bg-white/70 py-16 ring-1 ring-emerald-900/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold text-forest sm:text-4xl">How it works</h2>
          <div className="relative mt-10">
            <svg className="absolute left-0 right-0 top-7 hidden h-4 w-full md:block" viewBox="0 0 1000 16" preserveAspectRatio="none" aria-hidden="true">
              <path className="grow-path" d="M110 8 C 300 -4, 420 20, 500 8 S 760 -4, 890 8" fill="none" stroke="#8DBF63" strokeWidth="2.5" />
            </svg>
            <ol className="relative grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.title} className="md:text-center">
                    <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-forest text-harvest ring-8 ring-cream">
                      <Icon className="h-6 w-6" />
                      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-harvest font-display text-sm font-extrabold text-forest-950">{i + 1}</span>
                    </span>
                    <h3 className="mt-4 font-display text-xl font-bold text-forest">{s.title}</h3>
                    <p className="mt-1.5 text-slate-600 md:mx-auto md:max-w-xs">{s.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ── What you can do ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-[28px] bg-forest p-8 text-white lg:col-span-7 sm:p-10">
            <h2 className="font-display text-3xl font-extrabold">What you can do here</h2>
            <ul className="mt-6 space-y-4">
              {OFFERS.map((o) => (
                <li key={o} className="flex gap-3 text-emerald-50">
                  <Sprout className="mt-0.5 h-5 w-5 shrink-0 text-harvest" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/sevai/market" className="nv-btn-accent !rounded-full"><Store className="h-4 w-4" /> Buy & sell market</Link>
              <Link to="/farming" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10">
                <BookOpen className="h-4 w-4" /> Crop guides
              </Link>
            </div>
            <div className="footer-paddy absolute inset-x-0 bottom-0 opacity-30" aria-hidden="true" />
          </div>
          <div className="flex flex-col justify-between rounded-[28px] bg-harvest/15 p-8 ring-1 ring-harvest/40 lg:col-span-5 sm:p-10">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-forest">Need help with a booking or signing up?</h2>
              <p className="mt-2 text-slate-700">Call the farmer helpdesk or write to us.</p>
            </div>
            <div className="mt-6 space-y-2">
              <a href="tel:+918148402208" className="block font-display text-3xl font-extrabold text-forest hover:underline">+91 81484 02208</a>
              <a href="mailto:nammavivasayee30@gmail.com" className="block text-forest/80 hover:underline">nammavivasayee30@gmail.com</a>
            </div>
            <Link to="/contact" className="nv-btn-primary mt-6 self-start !rounded-full"><Phone className="h-4 w-4" /> Contact support</Link>
          </div>
        </div>
      </section>

      <FromTheFields />
    </div>
  );
}

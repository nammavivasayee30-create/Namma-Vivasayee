import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FloatingAssistant from "../components/FloatingAssistant";

// Screen flow like the app: each page slides in gently when you move between screens.
export default function MainLayout({ children }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  // Animate when moving to another section; steps inside one section (e.g. Book My Slot) keep their state.
  const section = pathname.split("/")[1] || "home";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const anim = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-charcoal">
      <Navbar />
      <motion.main key={section} className="flex-1" {...anim} transition={{ duration: 0.24, ease: "easeOut" }}>
        {children}
      </motion.main>
      <Footer />
      <FloatingAssistant />
    </div>
  );
}

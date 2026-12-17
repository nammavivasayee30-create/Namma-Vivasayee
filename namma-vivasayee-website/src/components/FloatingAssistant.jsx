import { useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { assistantAPI } from "../services/api";
import { useLang } from "../context/LangContext";

export default function FloatingAssistant() {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Vanakkam! I am Uzhavar Mitra, your agricultural assistant. Ask me about crops, pests, mandi prices, or Book My Slot services.",
    },
  ]);

  const send = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setBusy(true);
    try {
      const r = await assistantAPI.chat({ message: q, lang });
      setMessages((m) => [...m, { role: "assistant", text: r.reply || r.answer || "Here to help!" }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", text: err?.message || "Assistant is currently unavailable." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[380px] rounded-2xl border border-emerald-900/15 bg-white shadow-2xl overflow-hidden flex flex-col">
          <div className="bg-forest px-4 py-3 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-harvest text-forest-950 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold leading-none">Uzhavar Mitra AI</p>
                <p className="text-[11px] text-emerald-200 mt-0.5">24×7 Farming Assistant</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-forest-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-72 overflow-y-auto p-3.5 space-y-2.5 bg-cream/60">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-forest text-white rounded-br-sm"
                      : "bg-white border border-emerald-900/10 text-charcoal rounded-bl-sm shadow-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy && <p className="text-xs text-slate-500 italic">Thinking...</p>}
          </div>
          <form onSubmit={send} className="border-t border-emerald-900/10 bg-white p-2.5 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about crops, soil, or booking..."
              className="nv-input !py-2"
            />
            <button type="submit" disabled={busy || !input.trim()} className="nv-btn-primary !px-3.5 !py-2">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-forest px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-forest-800 transition-transform hover:scale-105 border-2 border-harvest"
      >
        <Bot className="h-5 w-5 text-harvest" />
        <span>Ask Uzhavar Mitra</span>
      </button>
    </div>
  );
}

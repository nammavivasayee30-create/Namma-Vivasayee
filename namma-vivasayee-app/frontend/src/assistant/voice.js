// Voice for the whole app in Tamil, English, Hindi, Kannada and Malayalam.
//   Listening (speech → text): the device's own engine
//     • Installed app (Android / iOS): @capacitor-community/speech-recognition
//     • Browser: the Web Speech API (SpeechRecognition)
//   Reading aloud (text → speech):
//     • the Namma Vivasayee server's voice (POST /api/tts — Python gTTS by default, no API key) when the app is connected —
//       the same natural voice on every phone, including languages the phone has no voice for;
//     • otherwise the device's own voice (@capacitor-community/text-to-speech or speechSynthesis).
import { Capacitor } from "@capacitor/core";
import { SpeechRecognition as NativeSTT } from "@capacitor-community/speech-recognition";
import { TextToSpeech as NativeTTS } from "@capacitor-community/text-to-speech";
import { googleSpeech } from "../api/uzhavan.js";
import { API_MODE } from "../api/http.js";

const native = () => Capacitor.isNativePlatform();
const LOCALE = { en: "en-IN", ta: "ta-IN", hi: "hi-IN", kn: "kn-IN", ml: "ml-IN" };
export const googleVoiceAvailable = () => API_MODE === "live";
const WebSR = () => (typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null);

/** Can this device turn speech into text? */
export async function canListen() {
  if (native()) {
    try { return (await NativeSTT.available()).available; } catch { return false; }
  }
  return !!WebSR();
}

/**
 * Starts listening. Calls onText(text) with the words heard so far and onEnd(finalText) once.
 * Returns a function that stops listening. Rejects with { code: "denied" | "unavailable" }.
 */
export async function listen(lang, { onText, onEnd }) {
  const locale = LOCALE[lang] || LOCALE.en;
  if (native()) {
    const perm = await NativeSTT.requestPermissions().catch(() => null);
    if (perm?.speechRecognition !== "granted") throw { code: "denied" };
    let last = "";
    let done = false;
    const finish = () => { if (done) return; done = true; NativeSTT.removeAllListeners().catch(() => {}); onEnd(last); };
    await NativeSTT.addListener("partialResults", (d) => { last = d.matches?.[0] || last; onText(last); });
    await NativeSTT.addListener("listeningState", (d) => { if (d.status === "stopped") finish(); });
    NativeSTT.start({ language: locale, partialResults: true, popup: false, maxResults: 1 }).catch(() => finish());
    return () => { NativeSTT.stop().catch(() => {}); setTimeout(finish, 600); };
  }
  const SR = WebSR();
  if (!SR) throw { code: "unavailable" };
  const rec = new SR();
  rec.lang = locale;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let text = "";
  let failed = null;
  rec.onresult = (e) => {
    text = Array.from(e.results).map((r) => r[0].transcript).join(" ").trim();
    onText(text);
  };
  rec.onerror = (e) => { failed = e.error; };
  return new Promise((resolve, reject) => {
    rec.onstart = () => resolve(() => rec.stop());
    rec.onend = () => {
      if (failed === "not-allowed" || failed === "service-not-allowed") reject({ code: "denied" });
      onEnd(text);
    };
    try { rec.start(); } catch { reject({ code: "unavailable" }); }
  });
}

/** Plain text for reading aloud: no Markdown symbols. */
export function speakable(md) {
  return md
    .replace(/\*\*|__|`|#+\s?/g, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*(\d+)\.\s+/gm, "$1. ")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, ". ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

function webVoice(lang) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const want = (LOCALE[lang] || LOCALE.en).toLowerCase();
  return voices.find((v) => v.lang.toLowerCase() === want)
    || voices.find((v) => v.lang.toLowerCase().startsWith(lang))
    || (lang === "en" ? voices.find((v) => v.lang.toLowerCase().startsWith("en")) : null);
}

/** Is there a voice for this language (Google voice from the server, or one on this device)? */
export async function hasVoice(lang) {
  if (googleVoiceAvailable()) return true;
  if (native()) {
    try { return (await NativeTTS.isLanguageSupported({ lang: LOCALE[lang] })).supported; } catch { return false; }
  }
  if (!window.speechSynthesis) return false;
  if (!window.speechSynthesis.getVoices().length) {
    await new Promise((r) => { window.speechSynthesis.onvoiceschanged = r; setTimeout(r, 800); });
  }
  return !!webVoice(lang);
}

export const canSpeak = () => googleVoiceAvailable() || native() || (typeof window !== "undefined" && !!window.speechSynthesis);

let token = 0;
let audioEl = null;

/** Splits long text into pieces the server accepts (sentence ends first). */
function pieces(plain, max = 1200) {
  const parts = plain.match(/[^.!?।\n]+[.!?।]?/g) || [plain];
  const out = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = ""; }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function speakGoogle(plain, lang, my) {
  for (const part of pieces(plain)) {
    if (my !== token) return true;
    const url = await googleSpeech(part, lang);
    if (!url) return false;
    if (my !== token) { URL.revokeObjectURL(url); return true; }
    await new Promise((resolve) => {
      audioEl = new Audio(url);
      audioEl.onended = audioEl.onerror = () => { URL.revokeObjectURL(url); resolve(); };
      audioEl.play().catch(() => resolve());
    });
  }
  return true;
}

/** Reads text aloud; resolves when finished or stopped. Returns "google" | "device" | "none". */
export async function speak(text, lang) {
  const my = ++token;
  await stopSpeaking(false);
  const plain = speakable(text);
  if (!plain) return "none";
  if (googleVoiceAvailable() && (await speakGoogle(plain, lang, my))) return "google";
  if (my !== token) return "none";
  if (native()) {
    await NativeTTS.speak({ text: plain, lang: LOCALE[lang] || LOCALE.en, rate: 0.95, category: "playback" }).catch(() => {});
    return "device";
  }
  const synth = window.speechSynthesis;
  if (!synth) return "none";
  // Browsers cut off very long utterances, so read sentence by sentence.
  const parts = plain.match(/[^.!?।]+[.!?।]?/g) || [plain];
  const voice = webVoice(lang);
  for (const part of parts) {
    if (my !== token) return "device";
    const s = part.trim();
    if (!s) continue;
    await new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(s);
      u.lang = LOCALE[lang] || LOCALE.en;
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.onend = resolve;
      u.onerror = resolve;
      synth.speak(u);
    });
  }
  return "device";
}

export async function stopSpeaking(bump = true) {
  if (bump) token++;
  if (audioEl) { const a = audioEl; audioEl = null; a.pause(); a.onended?.(); } // resolves the waiting speak()
  if (native()) { await NativeTTS.stop().catch(() => {}); return; }
  window.speechSynthesis?.cancel();
}

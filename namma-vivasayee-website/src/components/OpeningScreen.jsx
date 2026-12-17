// The website's opening, as in the earlier Namma Vivasayee version: name, the farmer, and the
// Thirukkural couplets on farming flowing past as a marquee — about 3 seconds, with soft birdsong.
// Shown once per browser visit. Tap anywhere (or press a key) to skip.
//
// Sound: browsers only allow sound to start by itself on sites a person has used before.
// When the browser holds it back, a "Play birdsong" button appears, and any tap on the opening starts it.
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import "../styles/opening.css";

// Couplets from the chapters உழவு (farming) and வான்சிறப்பு (rain).
const KURALS = [
  ["சுழன்றும்ஏர்ப் பின்னது உலகம் அதனால்", "உழந்தும் உழவே தலை."],
  ["உழுவார் உலகத்தார்க்கு ஆணிஅஃ தாற்றாது", "எழுவாரை எல்லாம் பொறுத்து."],
  ["உழுதுண்டு வாழ்வாரே வாழ்வார்மற் றெல்லாம்", "தொழுதுண்டு பின்செல் பவர்."],
  ["பலகுடை நீழலும் தங்குடைக்கீழ்க் காண்பர்", "அலகுடை நீழ லவர்."],
  ["இரவார் இரப்பார்க்கொன்று ஈவர் கரவாது", "கைசெய்தூண் மாலை யவர்."],
  ["உழவினார் கைம்மடங்கின் இல்லை விழைவதூஉம்", "விட்டேம்என் பார்க்கும் நிலை."],
  ["தொடிப்புழுதி கஃசா உணக்கின் பிடித்தெருவும்", "வேண்டாது சாலப் படும்."],
  ["ஏரினும் நன்றால் எருவிடுதல் கட்டபின்", "நீரினும் நன்றதன் காப்பு."],
  ["செல்லான் கிழவன் இருப்பின் நிலம்புலந்து", "இல்லாளின் ஊடி விடும்."],
  ["இலமென்று அசைஇ இருப்பாரைக் காணின்", "நிலமென்னும் நல்லாள் நகும்."],
  ["விசும்பின் துளிவீழின் அல்லால்மற் றாங்கே", "பசும்புல் தலைகாண்பது அரிது."],
  ["நெடுங்கடலும் தன்நீர்மை குன்றும் தடிந்தெழிலி", "தான்நல்கா தாகி விடின்."],
  ["நீர்இன்று அமையாது உலகெனின் யார்யார்க்கும்", "வான்இன்று அமையாது ஒழுக்கு."],
];

const SHOW_MS = 3000;
const KEY = "nv_web_opening_seen";
const seen = () => {
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return true; }
};

export default function OpeningScreen({ children }) {
  const [show, setShow] = useState(() => !seen());
  const [leaving, setLeaving] = useState(false);
  const [blocked, setBlocked] = useState(false); // the browser held the sound back
  const [muted, setMuted] = useState(false);
  const audioRef = useRef(null);
  // Start the marquee at a different couplet each visit.
  const [first] = useState(() => Math.floor(Math.random() * KURALS.length));
  const ordered = [...KURALS.slice(first), ...KURALS.slice(0, first)];

  useEffect(() => {
    if (show) { try { sessionStorage.setItem(KEY, "1"); } catch { /* storage unavailable */ } }
  }, [show]);

  const playSound = useCallback(() => {
    const a = audioRef.current;
    if (!a || muted) return;
    a.volume = 0.7;
    const p = a.play();
    if (p && typeof p.then === "function") p.then(() => setBlocked(false)).catch(() => setBlocked(true));
  }, [muted]);

  const fadeOutSound = useCallback(() => {
    const a = audioRef.current;
    if (!a || a.paused) return;
    const step = () => {
      a.volume = Math.max(0, a.volume - 0.08);
      if (a.volume > 0.01) setTimeout(step, 60);
      else a.pause();
    };
    step();
  }, []);

  const close = useCallback(() => {
    setLeaving(true);
    fadeOutSound();
    setTimeout(() => setShow(false), 450);
  }, [fadeOutSound]);

  useEffect(() => {
    if (!show) return undefined;
    playSound();
    const timer = setTimeout(close, SHOW_MS);
    const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") close(); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(timer); window.removeEventListener("keydown", onKey); };
  }, [show, playSound, close]);

  return (
    <>
      {children}
      {show && (
        <div
          className={`opening${leaving ? " opening--leaving" : ""}`}
          role="dialog"
          aria-label="Namma Vivasayee"
          onClick={() => (blocked ? playSound() : close())}
        >
          <audio ref={audioRef} preload="auto">
            <source src="/audio/birdsong.ogg" type="audio/ogg" />
            <source src="/audio/birdsong.mp3" type="audio/mpeg" />
          </audio>

          <div className="opening__inner">
            <img className="opening__logo" src="/logo.png" alt="" />
            <h1 className="opening__en notranslate" translate="no">NAMMA VIVASAYEE</h1>
            <p className="opening__ta notranslate" translate="no" lang="ta">நம்ம விவசாயி</p>
            <img className="opening__farmer" src="/media/opening-farmer.jpg" alt="A farmer walking through green paddy fields at sunrise" />
          </div>

          <div className="opening__kurals notranslate" translate="no" lang="ta" aria-label="Thirukkural couplets on farming">
            <div className="opening__track">
              {[0, 1].map((copy) =>
                ordered.map(([a, b], i) => (
                  <span key={`${copy}-${i}`} className="opening__kural" aria-hidden={copy === 1 || undefined}>
                    <span>{a}</span>
                    <span>{b}</span>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="opening__bar">
            {blocked && !muted ? (
              <button type="button" className="opening__btn" onClick={(e) => { e.stopPropagation(); playSound(); }}>
                <Volume2 className="h-4 w-4" /> Play birdsong
              </button>
            ) : (
              <button
                type="button"
                className="opening__btn opening__btn--quiet"
                aria-pressed={muted}
                onClick={(e) => { e.stopPropagation(); setMuted((m) => { const next = !m; if (next) audioRef.current?.pause(); return next; }); }}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} {muted ? "Sound off" : "Sound on"}
              </button>
            )}
            <button type="button" className="opening__btn" onClick={(e) => { e.stopPropagation(); close(); }}>Skip</button>
          </div>
        </div>
      )}
    </>
  );
}

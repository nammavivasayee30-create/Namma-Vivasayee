import { useEffect, useState } from "react";
import { logoFor, media } from "../data/content.js";
import { useI18n } from "../i18n/I18nContext.jsx";

// Your opening screen: app name, farmer artwork and a random Thirukkural from உழவு / வான்சிறப்பு.
// Shown once per browser session, then the dashboard opens.
const thirukkurals = [
  "சுழன்றும்ஏர்ப் பின்னது உலகம் அதனால்\nஉழந்தும் உழவே தலை.",
  "உழுவார் உலகத்தார்க்கு ஆணிஅஃ தாற்றாது\nஎழுவாரை எல்லாம் பொறுத்து.",
  "உழுதுண்டு வாழ்வாரே வாழ்வார்மற் றெல்லாம்\nதொழுதுண்டு பின்செல் பவர்.",
  "பலகுடை நீழலும் தங்குடைக்கீழ்க் காண்பர்\nஅலகுடை நீழ லவர்.",
  "இரவார் இரப்பார்க்கொன்று ஈவர் கரவாது\nகைசெய்தூண் மாலை யவர்.",
  "உழவினார் கைம்மடங்கின் இல்லை விழைவதூஉம்\nவிட்டேம்என் பார்க்கும் நிலை.",
  "தொடிப்புழுதி கஃசா உணக்கின் பிடித்தெருவும்\nவேண்டாது சாலப் படும்.",
  "ஏரினும் நன்றால் எருவிடுதல் கட்டபின்\nநீரினும் நன்றதன் காப்பு.",
  "செல்லான் கிழவன் இருப்பின் நிலம்புலந்து\nஇல்லாளின் ஊடி விடும்.",
  "இலமென்று அசைஇ இருப்பாரைக் காணின்\nநிலமென்னும் நல்லாள் நகும்.",
  "விசும்பின் துளிவீழின் அல்லால்மற் றாங்கே\nபசும்புல் தலைகாண்பது அரிது.",
  "நெடுங்கடலும் தன்நீர்மை குன்றும் தடிந்தெழிலி\nதான்நல்கா தாகி விடின்.",
  "நீர்இன்று அமையாது உலகெனின் யார்யார்க்கும்\nவான்இன்று அமையாது ஒழுக்கு.",
];

const SPLASH_MS = 3200;

export default function Splash({ onDone }) {
  const { t, base } = useI18n();
  const [kural] = useState(() => thirukkurals[Math.floor(Math.random() * thirukkurals.length)]);

  useEffect(() => {
    const timer = setTimeout(onDone, SPLASH_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="splash" onClick={onDone} role="presentation">
      <div className="splash__content">
        <div className="splash__brand">
          <img className="splash__logo" src={logoFor(base)} alt="Namma Vivasayee logo" />
          <h1 className="splash__en notranslate" translate="no">NAMMA VIVASAYEE</h1>
          <p className="splash__ta notranslate" translate="no">நம்ம விவசாயி</p>
        </div>
        <img className="splash__art" src={media("splash-farmer.jpg")} alt="" />
        <blockquote className="splash__kural notranslate" translate="no">{kural}</blockquote>
        <button type="button" className="btn btn-yellow" onClick={onDone}>{t("skip")}</button>
      </div>
    </div>
  );
}

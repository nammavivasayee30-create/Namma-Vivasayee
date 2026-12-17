import { useCallback, useEffect, useState } from "react";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { IChevronL, IChevronR, IClose } from "./Icons.jsx";

const FLASH_EVERY_MS = 4500;

// Full-width photo slideshow with a white "flash" between pictures.
export function HeroFlash({ items, children }) {
  const { base, t } = useI18n();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = useCallback((d) => setI((x) => (x + d + items.length) % items.length), [items.length]);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => go(1), FLASH_EVERY_MS);
    return () => clearInterval(timer);
  }, [paused, go]);

  return (
    <section className="hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label={t("galleryTitle")}>
      {items.map((it, k) => (
        <img key={it.src} className={`hero__img${k === i ? " is-on" : ""}`} src={it.src} alt={k === i ? pick(it.caption, base) : ""} aria-hidden={k !== i} />
      ))}
      <div key={i} className="hero__flash" aria-hidden="true" />
      <div className="hero__shade" aria-hidden="true" />
      <div className="hero__content">{children}</div>
      <div className="hero__bar">
        <p className="hero__caption" aria-live="polite">{pick(items[i].caption, base)}</p>
        <div className="hero__controls">
          <button type="button" className="round-btn" onClick={() => go(-1)} aria-label={t("prevPhoto")}><IChevronL /></button>
          <div className="hero__dots">
            {items.map((it, k) => (
              <button key={it.src} type="button" className={`dot${k === i ? " is-on" : ""}`} onClick={() => setI(k)} aria-label={`${t("photo")} ${k + 1}`} aria-current={k === i || undefined} />
            ))}
          </div>
          <button type="button" className="round-btn" onClick={() => go(1)} aria-label={t("nextPhoto")}><IChevronR /></button>
        </div>
      </div>
    </section>
  );
}

// Endless scrolling strip of photos; pauses on hover or focus. Tapping a photo opens it large.
export function Marquee({ items }) {
  const { base, t } = useI18n();
  const [open, setOpen] = useState(null);
  const loop = [...items, ...items];
  return (
    <>
      <div className="marquee" aria-label={t("galleryTitle")}>
        <div className="marquee__track">
          {loop.map((it, k) => (
            <button key={k} type="button" className="marquee__item" onClick={() => setOpen(k % items.length)}
              tabIndex={k < items.length ? 0 : -1} aria-hidden={k >= items.length || undefined}>
              <img src={it.src} alt={pick(it.caption, base)} loading="lazy" />
              <span>{pick(it.caption, base)}</span>
            </button>
          ))}
        </div>
      </div>
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({ items, start, onClose }) {
  const { base, t } = useI18n();
  const [i, setI] = useState(start);
  const go = (d) => setI((x) => (x + d + items.length) % items.length);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((x) => (x + 1) % items.length);
      if (e.key === "ArrowLeft") setI((x) => (x - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, items.length]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={t("galleryTitle")}>
      <button type="button" className="lightbox__scrim" onClick={onClose} aria-label={t("close")} />
      <figure className="lightbox__fig">
        <img src={items[i].src} alt={pick(items[i].caption, base)} />
        <figcaption>{pick(items[i].caption, base)} · {i + 1} / {items.length}</figcaption>
      </figure>
      <button type="button" className="round-btn lightbox__prev" onClick={() => go(-1)} aria-label={t("prevPhoto")}><IChevronL /></button>
      <button type="button" className="round-btn lightbox__next" onClick={() => go(1)} aria-label={t("nextPhoto")}><IChevronR /></button>
      <button type="button" className="round-btn round-btn--yellow lightbox__close" onClick={onClose} aria-label={t("close")}><IClose /></button>
    </div>
  );
}

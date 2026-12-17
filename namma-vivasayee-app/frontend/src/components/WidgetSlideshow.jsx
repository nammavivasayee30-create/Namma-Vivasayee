import { useState, useEffect } from "react";
import { media, vivImg } from "../data/content.js";
import "../styles/mobile-app.css";

export default function WidgetSlideshow({ slides = [], autoPlayInterval = 3800, ariaLabel = "Slideshow" }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, autoPlayInterval);
    return () => clearInterval(timer);
  }, [slides, autoPlayInterval]);

  if (!slides || slides.length === 0) return null;

  const prevSlide = (e) => {
    e.stopPropagation();
    setCurrent((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const nextSlide = (e) => {
    e.stopPropagation();
    setCurrent((prev) => (prev + 1) % slides.length);
  };

  const resolveImg = (src) => {
    if (!src) return media("hd/gallery-fields-hd.jpg");
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) return src;
    if (src.startsWith("images/")) return vivImg(src);
    return media(src);
  };

  return (
    <div className="farming-slideshow" aria-label={ariaLabel}>
      {slides.map((slide, idx) => {
        const isActive = idx === current;
        return (
          <div key={idx} className={`farming-slideshow__slide${isActive ? " is-active" : ""}`}>
            <img
              src={resolveImg(slide.image)}
              alt={slide.title || "Slide"}
              className="farming-slideshow__img"
              loading={idx === 0 ? "eager" : "lazy"}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = media("hd/gallery-fields-hd.jpg");
              }}
            />
            <div className="farming-slideshow__overlay">
              {slide.tag && <span className="farming-slideshow__tag">{slide.tag}</span>}
              {slide.title && <h3 className="farming-slideshow__title">{slide.title}</h3>}
              {slide.sub && <p className="farming-slideshow__sub">{slide.sub}</p>}
            </div>
          </div>
        );
      })}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="farming-slideshow__arrow farming-slideshow__arrow--prev"
            onClick={prevSlide}
            aria-label="Previous Slide"
          >
            ‹
          </button>
          <button
            type="button"
            className="farming-slideshow__arrow farming-slideshow__arrow--next"
            onClick={nextSlide}
            aria-label="Next Slide"
          >
            ›
          </button>

          <div className="farming-slideshow__dots">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`farming-slideshow__dot${idx === current ? " is-active" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrent(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

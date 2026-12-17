// Horizontal row that is easy to scroll on every device: a visible scrollbar, ‹ › buttons on desktop,
// and the mouse wheel moves the row sideways (until its end, then the page scrolls as usual).
import { useCallback, useEffect, useRef, useState } from "react";
import { IChevronL, IChevronR } from "./Icons.jsx";

export default function HScroll({ className = "", children, label, ...rest }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ l: true, r: true });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({ l: el.scrollLeft <= 2, r: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    update();
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
      if (atStart || atEnd) return; // let the page scroll
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => { el.removeEventListener("wheel", onWheel); el.removeEventListener("scroll", update); ro?.disconnect(); };
  }, [update, children]);
  const by = (dir) => ref.current?.scrollBy({ left: dir * Math.max(160, ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className="hrow">
      <button type="button" className="hrow__btn hrow__btn--l" onClick={() => by(-1)} hidden={edge.l} aria-label="Scroll left"><IChevronL size={18} /></button>
      <div ref={ref} className={className} tabIndex={0} aria-label={label} {...rest}>{children}</div>
      <button type="button" className="hrow__btn hrow__btn--r" onClick={() => by(1)} hidden={edge.r} aria-label="Scroll right"><IChevronR size={18} /></button>
    </div>
  );
}

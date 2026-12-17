// The app's dashboard pieces, used on the website's home page and dashboard:
// Thirukkural of the day, the 7 feature widgets, tool shortcuts, the photo slideshow and the marquee.
import { AppI18n } from "./AppScreen";
import { KuralCard, FeatureWidgets, ToolShortcuts } from "../app-shared/pages/Dashboard.jsx";
import WidgetSlideshow from "../app-shared/components/WidgetSlideshow.jsx";
import { Marquee } from "../app-shared/components/Gallery.jsx";
import { GALLERY } from "../app-shared/data/content.js";
import { useI18n, pick } from "../app-shared/i18n/I18nContext.jsx";

const Block = ({ children, className = "" }) => (
  <AppI18n>
    <div className={`nv-app nv-web-block ${className}`}>{children}</div>
  </AppI18n>
);

export function WebKural() {
  return <Block><KuralCard /></Block>;
}

export function WebWidgets({ tools = true }) {
  return (
    <Block>
      <FeatureWidgets />
      {tools && <ToolShortcuts />}
    </Block>
  );
}

function GallerySlides() {
  const { base } = useI18n();
  const slides = GALLERY.map((g) => ({
    image: g.src,
    tag: pick(g.eyebrow, base),
    title: pick(g.title, base),
    sub: pick(g.caption, base),
  }));
  return <WidgetSlideshow slides={slides} ariaLabel="Namma Vivasayee photos" />;
}

export function WebSlideshow() {
  return <Block><GallerySlides /></Block>;
}

export function WebMarquee() {
  return <Block><Marquee items={GALLERY} /></Block>;
}

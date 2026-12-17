import { API_BASE_URL } from "../services/api";

export function resolveAssetUrl(path = "") {
  if (!path) return "/media/hd/gallery-fields-hd.jpg";
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  if (path.startsWith("/api/")) return `${API_BASE_URL}${path}`;
  if (path.startsWith("api/")) return `${API_BASE_URL}/${path}`;
  if (/^\/?(media|vivasayam)\//.test(path)) return `/${path.replace(/^\//, "")}`;
  if (path.startsWith("images/")) return `/vivasayam/${path}`;
  if (path.startsWith("hd/")) return `/media/${path}`;
  if (path.startsWith("/")) return path;
  return `/media/${path}`;
}

export const CATEGORY_IMAGE_MAP = {
  "equipment-rental": "/vivasayam/images/products/tractor-75hp-heavy.jpg",
  "seed-shops": "/media/market/paddy-seed.jpg",
  "soil-testing": "/vivasayam/images/products/soil-health-card-12.jpg",
  "organic-shops": "/vivasayam/images/soildisease.jpg",
  "agri-consultants": "/vivasayam/images/schemes.jpg",
  "cold-storage": "/vivasayam/images/products/cold-storage-commercial.jpg",
  "market-yard": "/vivasayam/images/market.jpg",
  "agri-tech": "/media/market/agri-drone.jpg",
  "transport-logistics": "/vivasayam/images/products/harvest-crop-transport.jpg",
  "expert-services": "/media/gallery-farmer.jpg",
  "testing-maintenance": "/vivasayam/images/products/farm-machinery-repair.jpg",
  "post-harvest": "/media/market/traditional-rice.jpg",
  "fertilizer-shops": "/vivasayam/images/fertilizers.jpg",
  "irrigation-services": "/media/hd/farming-solar-hd.jpg",
};

export function categoryImageUrl(cat) {
  if (!cat) return "/media/hd/gallery-fields-hd.jpg";
  if (cat.image) return resolveAssetUrl(cat.image);
  if (CATEGORY_IMAGE_MAP[cat.id]) return CATEGORY_IMAGE_MAP[cat.id];
  return "/media/hd/gallery-fields-hd.jpg";
}

export const BOOKING_SLOTS = [
  "09:00–11:00",
  "11:00–13:00",
  "14:00–16:00",
  "16:00–18:00",
];

// Book My Slot in the in-browser preview: the same Category → Service → Product data and rules as the Go server
// (viv_services + bms_services + bms_products, migrations 002/010–015), kept in this browser's demo storage.
import { BMS_CATEGORIES, BMS_PRODUCTS } from "../data/bookMySlotProducts.js";
import SVC from "../data/bms-services.json";

const noVivPrefix = (p = "") => String(p).replace(/^\/?vivasayam\//, "");
const SERVICE_OF = Object.fromEntries(SVC.services.flatMap((s) => s.productIds.map((id) => [id, s.id])));

/** Adds the 14 categories, the services and the products to older demo data (kept: anything already there). */
export function ensureBms(v) {
  let changed = false;
  v.services = v.services || [];
  for (const c of BMS_CATEGORIES) {
    if (!v.services.some((s) => s.id === c.id)) {
      v.services.push({ id: c.id, sort: 100 + v.services.length, icon: c.icon, image: noVivPrefix(c.image), ta: c.ta, en: c.en });
      changed = true;
    }
  }
  if (!Array.isArray(v.bmsServices)) {
    v.bmsServices = SVC.services.map((s) => ({ id: s.id, categoryId: s.categoryId, sort: s.sort, image: "", art: s.art, en: s.en, ta: s.ta }));
    changed = true;
  }
  if (!Array.isArray(v.bmsProducts)) {
    v.bmsProducts = BMS_PRODUCTS.map((p) => ({ ...p, serviceId: SERVICE_OF[p.id] || "", isActive: p.isActive !== false }));
    changed = true;
  }
  return changed;
}

const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.id).localeCompare(String(b.id));

/** The services and active products of one category, in the shape GET /api/vivasayam returns. */
export function bmsForCategory(v, categoryId) {
  return {
    services: (v.bmsServices || []).filter((s) => s.categoryId === categoryId).sort(bySort)
      .map(({ id, categoryId: c, image, art, en, ta }) => ({ id, categoryId: c, image, art, en, ta })),
    products: (v.bmsProducts || []).filter((p) => p.categoryId === categoryId && p.isActive !== false).sort(bySort),
  };
}

const clean = (s) => String(s ?? "").trim();

/** Admin: GET/POST/PUT/DELETE /api/admin/bms-products and /api/admin/bms-services. */
export function bmsAdminRoute(v, admin, method, path, body, h) {
  const { ok, fail, vivSave, audit } = h;
  let m;
  if (path === "/api/admin/bms-products" && method === "GET") {
    return ok({ products: [...v.bmsProducts].sort((a, b) => a.categoryId.localeCompare(b.categoryId) || bySort(a, b)) });
  }
  if ((path === "/api/admin/bms-products" && method === "POST") || ((m = path.match(/^\/api\/admin\/bms-products\/(.+)$/)) && method === "PUT")) {
    const p = body || {};
    if (!clean(p.title) || !clean(p.categoryId)) return fail(400, "Title and Category are required");
    if (!v.services.some((s) => s.id === clean(p.categoryId))) return fail(400, "Unknown category");
    const serviceId = clean(p.serviceId);
    if (serviceId) {
      const sv = v.bmsServices.find((s) => s.id === serviceId);
      if (!sv || sv.categoryId !== clean(p.categoryId)) return fail(400, "Choose a service that belongs to this product's category");
    }
    const id = clean(m ? decodeURIComponent(m[1]) : p.id) || `${clean(p.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${String(Date.now()).slice(-4)}`;
    const row = {
      ...p, id, serviceId, categoryId: clean(p.categoryId), title: clean(p.title),
      availability: clean(p.availability) || "Available", optionType: clean(p.optionType) || "Rental",
      providerName: clean(p.providerName) || "Namma Vivasayee Verified Hub", isActive: p.isActive !== false, sort: Number(p.sort) || 0,
    };
    const i = v.bmsProducts.findIndex((x) => x.id === id);
    if (i >= 0) v.bmsProducts[i] = { ...v.bmsProducts[i], ...row }; else v.bmsProducts.push(row);
    vivSave(v); audit(admin, "save-bms-product", "bms_products", id);
    return ok({ id, success: true });
  }
  if ((m = path.match(/^\/api\/admin\/bms-products\/(.+)$/)) && method === "DELETE") {
    const id = decodeURIComponent(m[1]);
    const before = v.bmsProducts.length;
    v.bmsProducts = v.bmsProducts.filter((p) => p.id !== id);
    if (v.bmsProducts.length === before) return fail(404, "Product not found");
    vivSave(v); audit(admin, "delete-bms-product", "bms_products", id);
    return ok({ success: true });
  }
  if (path === "/api/admin/bms-services" && method === "GET") {
    return ok({ services: [...v.bmsServices].sort((a, b) => a.categoryId.localeCompare(b.categoryId) || bySort(a, b))
      .map((s) => ({ ...s, products: v.bmsProducts.filter((p) => p.serviceId === s.id).length })) });
  }
  if ((path === "/api/admin/bms-services" && method === "POST") || ((m = path.match(/^\/api\/admin\/bms-services\/(.+)$/)) && method === "PUT")) {
    const b = body || {};
    const en = { title: clean(b.en?.title), description: clean(b.en?.description) };
    const ta = { title: clean(b.ta?.title), description: clean(b.ta?.description) };
    if (!en.title || !clean(b.categoryId)) return fail(400, "Service name and category are required");
    if (en.title.length > 120 || ta.title.length > 160) return fail(400, "Service name or description is too long");
    if (!v.services.some((s) => s.id === clean(b.categoryId))) return fail(400, "Unknown category");
    const id = clean(m ? decodeURIComponent(m[1]) : b.id) || `${en.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "service"}-${String(Date.now()).slice(-4)}`;
    const row = { id, categoryId: clean(b.categoryId), sort: Number(b.sort) || 0, image: clean(b.image), art: clean(b.art), en, ta };
    const i = v.bmsServices.findIndex((x) => x.id === id);
    if (i >= 0) v.bmsServices[i] = row; else v.bmsServices.push(row);
    // Products keep their category: a service moved to another category takes none of them along.
    v.bmsProducts.forEach((p) => { if (p.serviceId === id && p.categoryId !== row.categoryId) p.serviceId = ""; });
    vivSave(v); audit(admin, "save-bms-service", "bms_services", id);
    return ok({ id });
  }
  if ((m = path.match(/^\/api\/admin\/bms-services\/(.+)$/)) && method === "DELETE") {
    const id = decodeURIComponent(m[1]);
    if (v.bmsProducts.some((p) => p.serviceId === id)) return fail(409, "Move or delete this service's products first");
    const before = v.bmsServices.length;
    v.bmsServices = v.bmsServices.filter((s) => s.id !== id);
    if (v.bmsServices.length === before) return fail(404, "Service not found");
    vivSave(v); audit(admin, "delete-bms-service", "bms_services", id);
    return ok({});
  }
  return undefined;
}

/**
 * Checks a booking against the catalogue, like the Go server's createBooking: the product must exist, be active and
 * available, and belong to the chosen category and service. Returns { error } or the resolved names.
 */
export function resolveBmsBooking(v, body) {
  const categoryId = clean(body.categoryId) || clean(body.serviceId);
  const cat = v.services.find((s) => s.id === categoryId);
  if (!cat) return { error: "Please select a category" };
  const out = { categoryId, categoryName: clean(body.categoryName) || cat.en?.title || categoryId, productId: "", productName: "", bmsServiceId: clean(body.bmsServiceId), bmsServiceName: "", providerName: clean(body.providerName) };
  const productId = clean(body.productId);
  if (productId) {
    const p = v.bmsProducts.find((x) => x.id === productId);
    if (!p) return { error: "This product is no longer listed. Please choose it again from Book My Slot." };
    if (p.isActive === false || /^unavailable$/i.test(p.availability || "")) return { error: "This service / equipment is currently unavailable for booking." };
    if (p.categoryId !== categoryId) return { error: "This product does not belong to the selected category" };
    if (out.bmsServiceId && p.serviceId && out.bmsServiceId !== p.serviceId) return { error: "This product does not belong to the selected service" };
    out.bmsServiceId = out.bmsServiceId || p.serviceId || "";
    out.productId = p.id;
    out.productName = p.title;
    out.providerName = out.providerName || p.providerName || "";
  }
  if (out.bmsServiceId) {
    const sv = v.bmsServices.find((s) => s.id === out.bmsServiceId && s.categoryId === categoryId);
    if (!sv) return { error: "Unknown service for this category" };
    out.bmsServiceName = sv.en?.title || sv.id;
  }
  out.productName = out.productName || out.categoryName;
  return out;
}

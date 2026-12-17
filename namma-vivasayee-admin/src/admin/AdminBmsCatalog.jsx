import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { ICheck, IClose, ISprout } from "../components/Icons.jsx";

const CATEGORIES = [
  { id: "equipment-rental", name: "Farming Equipment Rental" },
  { id: "seed-shops", name: "Seed Selling Shops & Centres" },
  { id: "soil-testing", name: "Soil Testing Labs" },
  { id: "fertilizer-shops", name: "Fertilizer & Pesticide Shops" },
  { id: "organic-shops", name: "Organic Product Shops" },
  { id: "agri-consultants", name: "Agriculture Consultants & Helplines" },
  { id: "cold-storage", name: "Cold Storage & Warehouse" },
  { id: "market-yard", name: "Uzhavar Sandhai & Market Yards" },
  { id: "irrigation-services", name: "Irrigation Services" },
  { id: "agri-tech", name: "Advanced Agricultural Technology" },
  { id: "transport-logistics", name: "Transportation and Logistics" },
  { id: "expert-services", name: "Agricultural Expert Services" },
  { id: "testing-maintenance", name: "Testing and Farm Maintenance Services" },
  { id: "post-harvest", name: "Post-Harvest Processing" },
];

const PRESET_IMAGES = [
  { label: "Machinery / Tractor", path: "images/machinery.jpg" },
  { label: "Seeds / Crops", path: "images/seeds.jpg" },
  { label: "Edible Seeds / Millets", path: "images/eatingseeds.jpg" },
  { label: "Vegetables / Kits", path: "images/vegetables.jpg" },
  { label: "Soil Testing / Labs", path: "images/soildisease.jpg" },
  { label: "Fertilizers / Nutrients", path: "images/fertilizers.jpg" },
  { label: "Biopesticides / Sprays", path: "images/biopesticide.jpg" },
  { label: "Organic Products / Compost", path: "images/organic.jpg" },
  { label: "Herbal / Natural Inputs", path: "images/herbal.jpg" },
  { label: "Consultancy / Training", path: "images/education.jpg" },
  { label: "Smart Farming / Tech", path: "images/futuretech.jpg" },
  { label: "Government Schemes", path: "images/schemes.jpg" },
  { label: "Market / Warehouses", path: "images/market.jpg" },
  { label: "General Farming", path: "images/farming.webp" },
];

const BLANK_PRODUCT = {
  id: "",
  categoryId: "equipment-rental",
  categoryName: "Farming Equipment Rental",
  title: "",
  titleTa: "",
  image: "images/machinery.jpg",
  description: "",
  descriptionTa: "",
  specifications: "",
  specificationsTa: "",
  optionType: "Rental",
  price: "",
  priceUnit: "per hour",
  pricePerDay: "",
  pricePerAcre: "",
  purchasePrice: "",
  wholesalePrice: "",
  packSize: "",
  availability: "Available",
  bookingRequirements: "",
  bookingRequirementsTa: "",
  providerName: "Namma Vivasayee Verified Hub",
  providerInfo: "Verified & Certified Agricultural Service Provider",
  serviceLocations: "All Districts",
  isActive: true,
  sort: 10,
};

const resolveImgUrl = (pathOrUrl) => {
  if (!pathOrUrl) return "/vivasayam/images/machinery.jpg";
  const s = String(pathOrUrl).trim();
  if (/^(https?:\/\/|data:image\/)/i.test(s)) return s;
  return `/vivasayam/${s.replace(/^\/?vivasayam\//, "")}`;
};

export default function AdminBmsCatalog() {
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [svcEdit, setSvcEdit] = useState(null); // service being added / edited
  const loadServices = useCallback(() => adminAPI.getBmsServices().then((r) => setServices(r.services || [])).catch(() => {}), []);
  useEffect(() => { loadServices(); }, [loadServices]);
  const servicesOf = useCallback((catId) => services.filter((x) => x.categoryId === catId), [services]);
  const serviceName = useCallback((id) => services.find((x) => x.id === id)?.en?.title || "", [services]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  
  // Product details modal
  const [modalItem, setModalItem] = useState(null);
  const [isNew, setIsNew] = useState(false);
  
  // Dedicated Image Editor Modal
  const [imageModalItem, setImageModalItem] = useState(null);
  const [imageModalPreview, setImageModalPreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  const loadProducts = useCallback(() => {
    setBusy(true);
    adminAPI
      .getBmsProducts()
      .then((res) => {
        setProducts(res.products || []);
        setError("");
      })
      .catch((e) => setError(e.message || "Failed to load products"))
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts = {};
    CATEGORIES.forEach((c) => { counts[c.id] = 0; });
    products.forEach((p) => {
      if (counts[p.categoryId] !== undefined) {
        counts[p.categoryId]++;
      } else {
        counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  const shown = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = `${p.id || ""} ${p.title || ""} ${p.titleTa || ""} ${p.description || ""} ${p.specifications || ""} ${p.categoryName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, categoryFilter, search]);

  const openCreateModal = () => {
    setIsNew(true);
    const catId = categoryFilter === "all" ? "equipment-rental" : categoryFilter;
    const catName = CATEGORIES.find((c) => c.id === catId)?.name || "Farming Equipment Rental";
    setModalItem({
      ...BLANK_PRODUCT,
      categoryId: catId,
      categoryName: catName,
      serviceId: servicesOf(catId)[0]?.id || "",
    });
  };

  const openEditModal = (p) => {
    setIsNew(false);
    setModalItem({
      ...p,
      serviceLocations: Array.isArray(p.serviceLocations)
        ? p.serviceLocations.join(", ")
        : (p.serviceLocations || "All Districts"),
      isActive: p.isActive !== false,
    });
  };

  const closeModal = () => {
    setModalItem(null);
  };

  const handleModalField = (key, val) => {
    setModalItem((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "categoryId") {
        const found = CATEGORIES.find((c) => c.id === val);
        if (found) next.categoryName = found.name;
        // A product belongs to a service of its own category.
        if (!servicesOf(val).some((x) => x.id === prev.serviceId)) next.serviceId = servicesOf(val)[0]?.id || "";
      }
      return next;
    });
  };

  // Dedicated Image Editor Actions
  const openImageModal = (p) => {
    setImageModalItem({ ...p });
    setImageModalPreview(p.image || "");
  };

  const closeImageModal = () => {
    setImageModalItem(null);
    setImageModalPreview("");
    setUploadingImage(false);
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      alert("Please select an image smaller than 8 MB.");
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      alert("Allowed formats: JPG, PNG, WEBP, GIF");
      return;
    }

    setUploadingImage(true);
    try {
      const res = await adminAPI.upload(file);
      if (res && res.url) {
        setImageModalPreview(res.url);
        setImageModalItem((prev) => ({ ...prev, image: res.url }));
      }
    } catch (err) {
      alert("Failed to upload image: " + (err.message || "Unknown error"));
    } finally {
      setUploadingImage(false);
    }
  };

  const saveProductImageOnly = async () => {
    if (!imageModalItem) return;
    setBusy(true);
    try {
      const payload = {
        ...imageModalItem,
        image: imageModalPreview.trim(),
        serviceLocations: Array.isArray(imageModalItem.serviceLocations)
          ? imageModalItem.serviceLocations
          : (imageModalItem.serviceLocations || "All Districts").split(",").map(s => s.trim()).filter(Boolean),
        isActive: imageModalItem.isActive !== false,
      };
      await adminAPI.saveBmsProduct(payload);
      setToast(`Image updated for "${imageModalItem.title}"!`);
      closeImageModal();
      loadProducts(); loadServices();
      setTimeout(() => setToast(""), 5000);
    } catch (err) {
      alert("Failed to update image: " + (err.message || "Unknown error"));
    } finally {
      setBusy(false);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    if (!modalItem.title.trim()) {
      alert("Product title is required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const payload = {
        ...modalItem,
        serviceLocations: typeof modalItem.serviceLocations === "string"
          ? modalItem.serviceLocations.split(",").map((s) => s.trim()).filter(Boolean)
          : (modalItem.serviceLocations || ["All Districts"]),
        isActive: modalItem.isActive !== false,
      };
      await adminAPI.saveBmsProduct(payload);
      setToast(isNew ? "Product added successfully!" : "Product updated successfully!");
      closeModal();
      loadProducts(); loadServices();
      setTimeout(() => setToast(""), 5000);
    } catch (err) {
      setError(err.message || "Failed to save product");
    } finally {
      setBusy(false);
    }
  };

  const deleteProduct = async (p) => {
    if (!window.confirm(`Are you sure you want to delete "${p.title}"?`)) return;
    setBusy(true);
    try {
      await adminAPI.deleteBmsProduct(p.id);
      setToast(`Product "${p.title}" deleted.`);
      loadProducts(); loadServices();
      setTimeout(() => setToast(""), 5000);
    } catch (err) {
      setError(err.message || "Failed to delete product");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      {/* Action Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ margin: 0, color: "#1a2e22", display: "flex", alignItems: "center", gap: "8px" }}>
            <ISprout size={24} /> Book My Slot — Product & Service Catalogue
          </h2>
          <p style={{ margin: "4px 0 0", color: "#555", fontSize: "0.9rem" }}>
            Complete control over all 14 categories: upload new photos, paste image URLs, add products, adjust rates, or delete entries.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-green"
          onClick={openCreateModal}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: "600" }}
        >
          <span style={{ fontSize: "1.2rem" }}>+</span> Add New Product / Service
        </button>
      </div>

      {toast && (
        <div className="toast" style={{ background: "#2e7d32", color: "#fff", padding: "12px 18px", borderRadius: "8px", fontWeight: "600", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>✓ {toast}</span>
          <button type="button" onClick={() => setToast("")} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "1.1rem" }}>✕</button>
        </div>
      )}

      {error && (
        <div style={{ background: "#ffebee", color: "#c62828", padding: "12px 18px", borderRadius: "8px", fontWeight: "600" }}>
          {error}
        </div>
      )}

      {/* Filter / Search Bar */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center", background: "#fff", padding: "12px 16px", borderRadius: "8px", border: "1px solid #e0e0e0" }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, machinery, seeds, specs across all categories..."
          style={{ flex: 1, minWidth: "240px", padding: "8px 12px", border: "1px solid #ccc", borderRadius: "6px" }}
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ padding: "8px 12px", border: "1px solid #ccc", borderRadius: "6px", fontWeight: "600", color: "#1a2e22" }}
        >
          <option value="all">All 14 Categories ({products.length} Total)</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({categoryCounts[c.id] || 0})
            </option>
          ))}
        </select>
        <span style={{ fontSize: "0.88rem", color: "#666", fontWeight: "600" }}>
          {shown.length} items shown
        </span>
      </div>

      {/* Table view */}
      {/* Services of the selected category (Category → Service → Product) */}
      {categoryFilter !== "all" && (
        <section className="adm-card bms-svc-admin" aria-label="Services in this category">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h3 className="adm-card__title" style={{ margin: 0 }}>Services in {CATEGORIES.find((c) => c.id === categoryFilter)?.name}</h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSvcEdit({ categoryId: categoryFilter, en: { title: "", description: "" }, ta: { title: "" }, art: "" })}>+ Add service</button>
          </div>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
            {servicesOf(categoryFilter).map((x) => (
              <li key={x.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid #e6efe9", borderRadius: 8 }}>
                <span style={{ flex: 1, minWidth: 0 }}><strong>{x.en?.title}</strong>{x.ta?.title && <small style={{ color: "#557560" }}> · {x.ta.title}</small>}<br /><small style={{ color: "#666" }}>{x.products} products · id {x.id}</small></span>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSvcEdit({ ...x })}>Edit</button>
                <button type="button" className="btn btn-danger btn-sm" disabled={x.products > 0} title={x.products > 0 ? "Move or delete its products first" : "Delete service"}
                  onClick={async () => { if (!window.confirm(`Delete the service "${x.en?.title}"?`)) return; try { await adminAPI.deleteBmsService(x.id); setToast("Service deleted"); loadServices(); } catch (err) { setError(err.message); } }}>Delete</button>
              </li>
            ))}
          </ul>
          {svcEdit && (
            <form className="adm-form" style={{ display: "grid", gap: 8, borderTop: "1px solid #e6efe9", paddingTop: 10 }}
              onSubmit={async (e) => { e.preventDefault(); try { await adminAPI.saveBmsService(svcEdit); setToast(svcEdit.id ? "Service updated" : "Service added"); setSvcEdit(null); loadServices(); } catch (err) { setError(err.message); } }}>
              <label className="fld"><span>Service name (English) *</span><input id="svc-en" required maxLength={120} value={svcEdit.en?.title || ""} onChange={(e) => setSvcEdit((v) => ({ ...v, en: { ...v.en, title: e.target.value } }))} /></label>
              <label className="fld"><span>Service name (Tamil)</span><input id="svc-ta" maxLength={160} value={svcEdit.ta?.title || ""} onChange={(e) => setSvcEdit((v) => ({ ...v, ta: { ...v.ta, title: e.target.value } }))} /></label>
              <label className="fld"><span>Short description</span><input id="svc-desc" maxLength={400} value={svcEdit.en?.description || ""} onChange={(e) => setSvcEdit((v) => ({ ...v, en: { ...v.en, description: e.target.value } }))} /></label>
              <label className="fld"><span>Image URL (optional — otherwise a product photo is used)</span><input id="svc-img" value={svcEdit.image || ""} onChange={(e) => setSvcEdit((v) => ({ ...v, image: e.target.value }))} /></label>
              <div style={{ display: "flex", gap: 8 }}><button type="submit" className="btn btn-green btn-sm">Save service</button><button type="button" className="btn btn-outline btn-sm" onClick={() => setSvcEdit(null)}>Cancel</button></div>
            </form>
          )}
        </section>
      )}

      <div className="adm-table-wrap" style={{ background: "#fff", borderRadius: "8px", border: "1px solid #e0e0e0", overflowX: "auto" }}>
        <table className="adm-table" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f6f8fa", borderBottom: "1.5px solid #d0d7de", textAlign: "left" }}>
              <th style={{ width: "70px", padding: "10px" }}>Image</th>
              <th style={{ padding: "10px" }}>Product / Service</th>
              <th style={{ padding: "10px" }}>Category</th>
              <th style={{ padding: "10px" }}>Option Type</th>
              <th style={{ padding: "10px" }}>Pricing / Rates</th>
              <th style={{ padding: "10px" }}>Pack / Specs</th>
              <th style={{ padding: "10px" }}>Status</th>
              <th style={{ padding: "10px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "2.5rem", color: "#666" }}>
                  {busy ? "Loading catalogue..." : "No products found matching criteria."}
                </td>
              </tr>
            ) : (
              shown.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "8px 10px" }}>
                    <div style={{ position: "relative", width: "52px", height: "52px", borderRadius: "6px", overflow: "hidden", border: "1px solid #ddd" }}>
                      <img
                        src={resolveImgUrl(p.image)}
                        alt={p.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          e.target.src = "/vivasayam/images/machinery.jpg";
                        }}
                      />
                    </div>
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <div style={{ fontWeight: "700", color: "#1a2e22" }}>{p.title}</div>
                    {p.titleTa && <div style={{ fontSize: "0.8rem", color: "#557560" }}>{p.titleTa}</div>}
                    <div style={{ fontSize: "0.72rem", color: "#888", fontFamily: "monospace" }}>ID: {p.id}</div>
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <span style={{ fontSize: "0.82rem", background: "#f0f7f2", padding: "3px 8px", borderRadius: "6px", color: "#007335", fontWeight: "600", display: "inline-block", marginBottom: "4px" }}>
                      {p.categoryName || p.categoryId}
                    </span>
                    <div style={{ fontSize: "0.78rem", color: p.serviceId ? "#1a2e22" : "#b42318", fontWeight: 600 }}>
                      {p.serviceId ? `› ${serviceName(p.serviceId)}` : "No service — not shown in Book My Slot"}
                    </div>
                    {p.providerName && (
                      <div style={{ fontSize: "0.74rem", color: "#666" }}>
                        {p.providerName}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <span style={{
                      fontSize: "0.76rem",
                      fontWeight: "700",
                      padding: "2px 8px",
                      borderRadius: "4px",
                      background: p.optionType === "Rental" ? "#e3f2fd" : p.optionType === "Buy" ? "#fff3e0" : "#f3e5f5",
                      color: p.optionType === "Rental" ? "#1565c0" : p.optionType === "Buy" ? "#e65100" : "#7b1fa2",
                    }}>
                      {p.optionType || "Service"}
                    </span>
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <div style={{ fontSize: "0.85rem" }}>
                      {p.price && (
                        <div>
                          <strong>{p.price}</strong> <span style={{ color: "#666", fontSize: "0.78rem" }}>{p.priceUnit}</span>
                        </div>
                      )}
                      {p.pricePerDay && (
                        <div style={{ color: "#00796b", fontSize: "0.78rem" }}>
                          Daily: <strong>{p.pricePerDay}</strong>
                        </div>
                      )}
                      {p.pricePerAcre && (
                        <div style={{ color: "#6a1b9a", fontSize: "0.78rem" }}>
                          Acre: <strong>{p.pricePerAcre}</strong>
                        </div>
                      )}
                      {p.purchasePrice && (
                        <div style={{ color: "#e65100", fontSize: "0.78rem" }}>
                          Buy: <strong>{p.purchasePrice}</strong>
                        </div>
                      )}
                      {p.wholesalePrice && (
                        <div style={{ color: "#ad1457", fontSize: "0.78rem" }}>
                          Wholesale: <strong>{p.wholesalePrice}</strong>
                        </div>
                      )}
                      {!p.price && !p.pricePerDay && !p.purchasePrice && (
                        <span style={{ color: "#888", fontStyle: "italic" }}>Contact for Price</span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    {p.packSize && (
                      <div style={{ fontSize: "0.8rem", fontWeight: "600", color: "#2e7d32", marginBottom: "3px" }}>
                        {p.packSize}
                      </div>
                    )}
                    <div style={{ fontSize: "0.76rem", color: "#555", maxWidth: "200px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.specifications || "—"}
                    </div>
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "3px 8px",
                        borderRadius: "12px",
                        fontSize: "0.76rem",
                        fontWeight: "700",
                        background: p.availability === "Available" ? "#e8f5e9" : "#fff8e1",
                        color: p.availability === "Available" ? "#2e7d32" : "#f57f17",
                      }}
                    >
                      {p.availability || "Available"}
                    </span>
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openImageModal(p)}
                        style={{ padding: "4px 8px", fontSize: "0.78rem", background: "#e8f5e9", color: "#1b5e20", border: "1px solid #c8e6c9" }}
                        title="Upload from PC or change image URL"
                      >
                        Edit Image
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(p)}
                        style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                      >
                        Edit Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteProduct(p)}
                        style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* DEDICATED IMAGE EDITOR MODAL */}
      {imageModalItem && (
        <div className="modal-backdrop" onClick={closeImageModal} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: "10px", width: "100%", maxWidth: "580px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, color: "#1a2e22" }}>
                Edit Image: {imageModalItem.title}
              </h3>
              <button type="button" className="btn-icon" onClick={closeImageModal} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}>
                ✕
              </button>
            </div>

            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Current Preview */}
              <div style={{ textAlign: "center", background: "#f6f8fa", padding: "16px", borderRadius: "8px", border: "1px dashed #ccc" }}>
                <div style={{ width: "240px", height: "160px", margin: "0 auto 10px", borderRadius: "8px", overflow: "hidden", border: "1px solid #ddd", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {imageModalPreview ? (
                    <img
                      src={resolveImgUrl(imageModalPreview)}
                      alt="Preview"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      onError={(e) => {
                        e.target.src = "/vivasayam/images/machinery.jpg";
                      }}
                    />
                  ) : (
                    <span style={{ color: "#999" }}>No Image Selected</span>
                  )}
                </div>
                <div style={{ fontSize: "0.85rem", color: "#555" }}>
                  Current Source: <code style={{ wordBreak: "break-all" }}>{imageModalPreview || "None"}</code>
                </div>
              </div>

              {/* Upload Option 1: From Computer */}
              <div style={{ background: "#e8f5e9", padding: "14px", borderRadius: "8px", border: "1px solid #c8e6c9" }}>
                <label style={{ display: "block", fontWeight: "700", color: "#1b5e20", marginBottom: "6px" }}>
                  1. Upload New Image from Your Computer
                </label>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    className="btn btn-green btn-sm"
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    disabled={uploadingImage}
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    {uploadingImage ? "Uploading to Cloud..." : "Choose Image File from PC"}
                  </button>
                  <span style={{ fontSize: "0.78rem", color: "#444" }}>
                    Max 8 MB (JPG, PNG, WEBP)
                  </span>
                </div>
              </div>

              {/* Upload Option 2: Paste Direct URL */}
              <div>
                <label style={{ display: "block", fontWeight: "700", color: "#1a2e22", marginBottom: "6px" }}>
                  2. Or Paste Any Web Image URL
                </label>
                <input
                  type="text"
                  value={imageModalPreview}
                  onChange={(e) => {
                    setImageModalPreview(e.target.value);
                    setImageModalItem((prev) => ({ ...prev, image: e.target.value }));
                  }}
                  placeholder="https://images.unsplash.com/... or https://..."
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: "6px" }}
                />
              </div>

              {/* Upload Option 3: Presets & Restore Default */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <span style={{ fontSize: "0.85rem", color: "#666" }}>Presets:</span>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        setImageModalPreview(e.target.value);
                        setImageModalItem((prev) => ({ ...prev, image: e.target.value }));
                      }
                    }}
                    style={{ padding: "4px 8px", fontSize: "0.82rem" }}
                  >
                    <option value="">Select preset...</option>
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.path} value={img.path}>{img.label}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const defaultPath = `vivasayam/images/products/${imageModalItem.id}.jpg`;
                    setImageModalPreview(defaultPath);
                    setImageModalItem((prev) => ({ ...prev, image: defaultPath }));
                  }}
                  style={{ background: "none", border: "none", color: "#1565c0", textDecoration: "underline", cursor: "pointer", fontSize: "0.82rem" }}
                >
                  Restore System Default Photo
                </button>
              </div>

              {/* Modal Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px", borderTop: "1px solid #eee", paddingTop: "14px" }}>
                <button type="button" className="btn btn-secondary" onClick={closeImageModal} disabled={busy || uploadingImage}>
                  Cancel
                </button>
                <button type="button" className="btn btn-green" onClick={saveProductImageOnly} disabled={busy || uploadingImage}>
                  <ICheck size={16} /> {busy ? "Saving Image..." : "Save Image"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL PRODUCT DETAILS EDIT / CREATE MODAL */}
      {modalItem && (
        <div className="modal-backdrop" onClick={closeModal} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "16px" }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: "10px", width: "100%", maxWidth: "780px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, color: "#1a2e22" }}>
                {isNew ? "Add New Product / Service" : `Edit Product: ${modalItem.title}`}
              </h3>
              <button type="button" className="btn-icon" onClick={closeModal} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}>
                ✕
              </button>
            </div>

            <form onSubmit={saveProduct} style={{ padding: "20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                {/* Category Selection */}
                <div>
                  <label className="fld">
                    <span className="lbl">Category *</span>
                    <select
                      value={modalItem.categoryId}
                      onChange={(e) => handleModalField("categoryId", e.target.value)}
                      required
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Service inside the category (Category → Service → Product) */}
                <div>
                  <label className="fld">
                    <span className="lbl">Service *</span>
                    <select id="bms-service" value={modalItem.serviceId || ""} onChange={(e) => handleModalField("serviceId", e.target.value)} required>
                      <option value="" disabled>Choose a service</option>
                      {servicesOf(modalItem.categoryId).map((x) => <option key={x.id} value={x.id}>{x.en?.title}</option>)}
                    </select>
                  </label>
                </div>

                {/* Unique ID */}
                <div>
                  <label className="fld">
                    <span className="lbl">Unique ID {isNew ? "(Auto-generated if empty)" : "(Locked)"}</span>
                    <input
                      type="text"
                      value={modalItem.id}
                      onChange={(e) => handleModalField("id", e.target.value)}
                      placeholder="e.g. tractor-rotavator-combo"
                      disabled={!isNew}
                    />
                  </label>
                </div>

                {/* Titles */}
                <div>
                  <label className="fld">
                    <span className="lbl">Title (English) *</span>
                    <input
                      type="text"
                      value={modalItem.title}
                      onChange={(e) => handleModalField("title", e.target.value)}
                      placeholder="e.g. Heavy Duty 50HP 4WD Tractor"
                      required
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Title (Tamil)</span>
                    <input
                      type="text"
                      value={modalItem.titleTa}
                      onChange={(e) => handleModalField("titleTa", e.target.value)}
                      placeholder="e.g. 50 HP 4WD டிராக்டர்"
                    />
                  </label>
                </div>

                {/* Option Type */}
                <div>
                  <label className="fld">
                    <span className="lbl">Option Type</span>
                    <select
                      value={modalItem.optionType}
                      onChange={(e) => handleModalField("optionType", e.target.value)}
                    >
                      <option value="Rental">Rental</option>
                      <option value="Buy">Buy (Retail Purchase)</option>
                      <option value="Service">Service</option>
                      <option value="Testing">Testing</option>
                      <option value="Wholesale">Wholesale</option>
                    </select>
                  </label>
                </div>

                {/* Availability */}
                <div>
                  <label className="fld">
                    <span className="lbl">Availability</span>
                    <select
                      value={modalItem.availability}
                      onChange={(e) => handleModalField("availability", e.target.value)}
                    >
                      <option value="Available">Available</option>
                      <option value="Limited Stock">Limited Stock</option>
                      <option value="Unavailable">Unavailable / Booked</option>
                    </select>
                  </label>
                </div>

                {/* Price Details */}
                <div>
                  <label className="fld">
                    <span className="lbl">Primary Rate / Price</span>
                    <input
                      type="text"
                      value={modalItem.price}
                      onChange={(e) => handleModalField("price", e.target.value)}
                      placeholder="e.g. ₹850 or ₹1,200"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Price Unit</span>
                    <input
                      type="text"
                      value={modalItem.priceUnit}
                      onChange={(e) => handleModalField("priceUnit", e.target.value)}
                      placeholder="e.g. per hour, per day, per 50kg bag, per test"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Price Per Day</span>
                    <input
                      type="text"
                      value={modalItem.pricePerDay}
                      onChange={(e) => handleModalField("pricePerDay", e.target.value)}
                      placeholder="e.g. ₹5,500"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Price Per Acre</span>
                    <input
                      type="text"
                      value={modalItem.pricePerAcre}
                      onChange={(e) => handleModalField("pricePerAcre", e.target.value)}
                      placeholder="e.g. ₹1,200"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Purchase Price</span>
                    <input
                      type="text"
                      value={modalItem.purchasePrice}
                      onChange={(e) => handleModalField("purchasePrice", e.target.value)}
                      placeholder="e.g. ₹6,80,000"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Wholesale Price</span>
                    <input
                      type="text"
                      value={modalItem.wholesalePrice}
                      onChange={(e) => handleModalField("wholesalePrice", e.target.value)}
                      placeholder="e.g. ₹5,90,000 / bulk rate"
                    />
                  </label>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Pack Size / Quantity / Unit Details</span>
                    <input
                      type="text"
                      value={modalItem.packSize}
                      onChange={(e) => handleModalField("packSize", e.target.value)}
                      placeholder="e.g. 50 kg bag, 1 Litre bottle, Single Unit, Sample / Test"
                    />
                  </label>
                </div>

                {/* Product Image Section with Upload + URL + Preview */}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Product Image (Upload from PC or Paste URL)</span>
                    <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginTop: "4px" }}>
                      <div
                        style={{
                          width: "80px",
                          height: "80px",
                          borderRadius: "8px",
                          border: "1.5px solid #d0d7de",
                          backgroundColor: "#f6f8fa",
                          overflow: "hidden",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {modalItem.image ? (
                          <img
                            src={resolveImgUrl(modalItem.image)}
                            alt="Preview"
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            onError={(e) => {
                              e.target.src = "/vivasayam/images/machinery.jpg";
                            }}
                          />
                        ) : (
                          <span style={{ fontSize: "0.75rem", color: "#888" }}>No Image</span>
                        )}
                      </div>

                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <input
                            type="text"
                            value={modalItem.image}
                            onChange={(e) => handleModalField("image", e.target.value)}
                            placeholder="Paste image URL (https://...) or storage path"
                            style={{ flex: 1, minWidth: "200px" }}
                          />
                          <select
                            onChange={(e) => {
                              if (e.target.value) handleModalField("image", e.target.value);
                            }}
                            style={{ padding: "6px 10px", fontSize: "0.85rem", maxWidth: "160px" }}
                          >
                            <option value="">Presets...</option>
                            {PRESET_IMAGES.map((img) => (
                              <option key={img.path} value={img.path}>
                                {img.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Direct File Upload button inside Details modal */}
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            Upload File from Computer
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              style={{ display: "none" }}
                              onChange={async (e) => {
                                if (e.target.files && e.target.files[0]) {
                                  try {
                                    setBusy(true);
                                    const res = await adminAPI.upload(e.target.files[0]);
                                    if (res && res.url) {
                                      handleModalField("image", res.url);
                                    }
                                  } catch (err) {
                                    alert("Upload failed: " + (err.message || "Unknown error"));
                                  } finally {
                                    setBusy(false);
                                  }
                                }
                              }}
                            />
                          </label>
                          <span style={{ fontSize: "0.78rem", color: "#666" }}>
                            Uploads immediately to cloud storage and sets URL.
                          </span>
                        </div>
                      </div>
                    </div>
                  </label>
                </div>

                {/* Description */}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Description (English)</span>
                    <textarea
                      rows="2"
                      value={modalItem.description}
                      onChange={(e) => handleModalField("description", e.target.value)}
                      placeholder="Description of the product or service..."
                    />
                  </label>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Description (Tamil)</span>
                    <textarea
                      rows="2"
                      value={modalItem.descriptionTa}
                      onChange={(e) => handleModalField("descriptionTa", e.target.value)}
                      placeholder="பொருள் அல்லது சேவை குறித்த விளக்கம்..."
                    />
                  </label>
                </div>

                {/* Specifications */}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Specifications / Technical Details (English)</span>
                    <textarea
                      rows="2"
                      value={modalItem.specifications}
                      onChange={(e) => handleModalField("specifications", e.target.value)}
                      placeholder="e.g. Engine capacity, PTO, power output, package contents..."
                    />
                  </label>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Specifications / Technical Details (Tamil)</span>
                    <textarea
                      rows="2"
                      value={modalItem.specificationsTa}
                      onChange={(e) => handleModalField("specificationsTa", e.target.value)}
                      placeholder="தொழில்நுட்ப விவரங்கள்..."
                    />
                  </label>
                </div>

                {/* Booking Requirements */}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Booking Requirements & Guidelines</span>
                    <textarea
                      rows="2"
                      value={modalItem.bookingRequirements}
                      onChange={(e) => handleModalField("bookingRequirements", e.target.value)}
                      placeholder="e.g. Minimum 2 hours booking. Operator included..."
                    />
                  </label>
                </div>

                {/* Provider Info */}
                <div>
                  <label className="fld">
                    <span className="lbl">Verified Provider Name</span>
                    <input
                      type="text"
                      value={modalItem.providerName}
                      onChange={(e) => handleModalField("providerName", e.target.value)}
                      placeholder="e.g. Namma Vivasayee Verified Hub"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Provider Details / Accreditation</span>
                    <input
                      type="text"
                      value={modalItem.providerInfo}
                      onChange={(e) => handleModalField("providerInfo", e.target.value)}
                      placeholder="e.g. TNAU Certified Operator"
                    />
                  </label>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="fld">
                    <span className="lbl">Service Locations (comma separated)</span>
                    <input
                      type="text"
                      value={modalItem.serviceLocations || ""}
                      onChange={(e) => handleModalField("serviceLocations", e.target.value)}
                      placeholder="e.g. Coimbatore, Pollachi, Tiruppur, Erode, All Districts"
                    />
                  </label>
                </div>

                <div>
                  <label className="fld">
                    <span className="lbl">Display Sort Order</span>
                    <input
                      type="number"
                      value={modalItem.sort}
                      onChange={(e) => handleModalField("sort", parseInt(e.target.value || "1", 10))}
                    />
                  </label>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "20px" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem", color: "#1a2e22" }}>
                    <input
                      type="checkbox"
                      checked={modalItem.isActive !== false}
                      onChange={(e) => handleModalField("isActive", e.target.checked)}
                      style={{ width: "18px", height: "18px" }}
                    />
                    <span>Active & Visible in Farmer Catalog</span>
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px", borderTop: "1px solid #eee", paddingTop: "16px" }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={busy}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-green" disabled={busy}>
                  <ICheck size={16} /> {busy ? "Saving..." : isNew ? "Add Product" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

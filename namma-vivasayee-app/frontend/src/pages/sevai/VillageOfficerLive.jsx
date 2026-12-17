import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { IPhone, IWhatsapp, ISearch } from "../../components/Icons.jsx";
import { logoFor } from "../../data/content.js";
import {
  UATT_DISTRICTS,
  fetchBlocks,
  fetchVillages,
  fetchAaoDetails,
  fetchAoDetails,
  officerPhotoUrl
} from "../../api/uzhavanLive.js";

// Pre-cached verified fallback for Ariyalur / Alanduraiyarkattalai (as shown in user request)
const FALLBACK_ARIYALUR = {
  village: {
    villageCode: "636486",
    villageName: "Alanduraiyarkattalai",
    villageNameTamil: "ஆலந்துரையார்கட்டளை",
    districtName: "Ariyalur",
    districtTamil: "அரியலூர்",
    blockName: "Ariyalur",
    blockTamil: "அரியலூர்"
  },
  aao: {
    mapped: true,
    date: "TUE (27/10/2026)",
    panchayat: "Alanduraiyarkattalai",
    tamil_panchayat: "ஆலந்துரையார்கட்டளை",
    contact_point: "VAO OFFICE",
    tamil_contact_point: "கிராம நிர்வாக அலுவலகம்",
    headquarter: "KARUPPILAKATTALAI",
    tamil_headquarter: "கருப்பிலாக்கட்டளை",
    mobile_number: "9751970038",
    aao_name: "T.LENIN",
    tamil_aao_name: "T.LENIN",
    designationName: "Assistant Agriculture Officer",
    designationNameTamil: "உதவி வேளாண்மை அலுவலர்",
    departmentName: "Department Of Agriculture",
    departmentNameTamil: "வேளாண்மைத்துறை",
    profilePhoto: "uploads/profile/profile_2509_e0c7847d22fe972e.jpg"
  },
  ao: [
    {
      officer_name: "SINDHUJA R",
      tamil_name: "சிந்துஜா ரா ",
      mobile_number: "6369654791",
      designation: "AO",
      profilePhoto: "uploads/profile/profile_1989_89bce44bb17e513e.jpg"
    },
    {
      officer_name: "A.Allwin",
      tamil_name: "G.Paul ஜேஹான்சன்",
      mobile_number: "9688457584",
      designation: "DYAO",
      profilePhoto: "uploads/profile/profile_296_04853eeade37cfb8.jpg"
    },
    {
      officer_name: "A.Arul",
      tamil_name: "அருள்",
      mobile_number: "9629985463",
      designation: "DYHO",
      profilePhoto: "uploads/profile/profile_4932_8e15b5e9859a591b.jpg"
    }
  ]
};

/* ── Namma Vivasayee Theme Colors (matching app theme.css) ── */
const NV = {
  brand: "#0a6b3d",           // deep field green
  brandDark: "#08552f",       // brand-700
  brandInk: "#0c2a1c",        // dark footer/heading
  spring: "#00d36a",          // spring-600 (highlight)
  springLight: "#e8fff3",     // spring-50
  sun: "#ffcf1f",             // yellow CTA
  sunDark: "#f5bd00",         // sun-600
  bg: "#f3f7f4",              // mist
  cardBg: "#FFFFFF",
  cardRadius: "16px",
  shadow: "0 4px 20px rgba(12, 42, 28, 0.08)",
  shadowLg: "0 8px 32px rgba(12, 42, 28, 0.14)",
  headerGradient: "linear-gradient(135deg, #0c2a1c 0%, #0a6b3d 50%, #10b981 100%)",
  visitGradient: "linear-gradient(135deg, #0c2a1c 0%, #0a6b3d 100%)",
  badgeBg: "#e8fff3",
  badgeColor: "#0a6b3d",
  badgeGovBg: "#fff8dc",
  badgeGovColor: "#7a5a00",
  muted: "#5a6b62",
  text: "#17271e",
  textDark: "#0c2a1c",
  borderLight: "#c9d7cf",
  borderSoft: "#e1e9e4",
  green: "#2E7D32",           // WhatsApp brand
};

// Day-name translation for scheduled visit date (e.g. "TUE (27/10/2026)" -> "செவ்வாய் (27/10/2026)")
function formatVisitDate(dateStr, isTa) {
  if (!dateStr) return "";
  if (!isTa) return dateStr;
  const dayMap = {
    MON: "திங்கள்",
    TUE: "செவ்வாய்",
    WED: "புதன்",
    THU: "வியாழன்",
    FRI: "வெள்ளி",
    SAT: "சனி",
    SUN: "ஞாயிறு",
  };
  return dateStr.replace(/\b(MON|TUE|WED|THU|FRI|SAT|SUN)\b/gi, (m) => dayMap[m.toUpperCase()] || m);
}

// Designation translation helper
function formatDesignation(desig, isTa) {
  if (!desig) return "";
  if (!isTa) return desig;
  const map = {
    AO: "வேளாண்மை அலுவலர் (AO)",
    DYAO: "துணை வேளாண்மை அலுவலர் (DYAO)",
    DYHO: "துணை தோட்டக்கலை அலுவலர் (DYHO)",
    HO: "தோட்டக்கலை அலுவலர் (HO)",
    AAO: "உதவி வேளாண்மை அலுவலர் (AAO)",
    ADA: "வேளாண்மை உதவி இயக்குநர் (ADA)",
  };
  return map[desig] || desig;
}

export default function VillageOfficerLive({ selectedDistrictName = "" }) {
  const { base, lang, t } = useI18n();
  const isTa = base === "ta" || lang === "ta";

  // Match initial district ID if prop provided
  const initDist = UATT_DISTRICTS.find(
    (d) => d.name.toLowerCase() === selectedDistrictName.toLowerCase()
  ) || UATT_DISTRICTS[0]; // Ariyalur is index 0 (id: 30)

  const [distId, setDistId] = useState(initDist.id);
  const [blocks, setBlocks] = useState([]);
  const [blockId, setBlockId] = useState("");
  const [villages, setVillages] = useState([]);
  const [villageCode, setVillageCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [aaoData, setAaoData] = useState(FALLBACK_ARIYALUR.aao);
  const [aoList, setAoList] = useState(FALLBACK_ARIYALUR.ao);
  const [currentInfo, setCurrentInfo] = useState(FALLBACK_ARIYALUR.village);
  const [searched, setSearched] = useState(true);
  const [openFinder, setOpenFinder] = useState(true);

  // Sync when parent filter changes
  useEffect(() => {
    if (selectedDistrictName) {
      const match = UATT_DISTRICTS.find(
        (d) => d.name.toLowerCase() === selectedDistrictName.toLowerCase()
      );
      if (match && match.id !== distId) {
        setDistId(match.id);
      }
    }
  }, [selectedDistrictName]);

  // Load blocks on district change
  useEffect(() => {
    let alive = true;
    fetchBlocks(distId).then((res) => {
      if (!alive) return;
      if (res && res.length > 0) {
        setBlocks(res);
        // If Ariyalur, prefer Ariyalur block (id: 361)
        const defBlock = res.find((b) => b.Block_Name === "Ariyalur") || res[0];
        setBlockId(defBlock.id);
      } else {
        setBlocks([]);
        setBlockId("");
      }
    });
    return () => { alive = false; };
  }, [distId]);

  // Load villages on block change
  useEffect(() => {
    if (!blockId) {
      setVillages([]);
      setVillageCode("");
      return;
    }
    let alive = true;
    fetchVillages(blockId).then((res) => {
      if (!alive) return;
      if (res && res.length > 0) {
        setVillages(res);
        // If Ariyalur block, prefer Alanduraiyarkattalai
        const defVil = res.find((v) =>
          v.villageName.toLowerCase().includes("alandurai")
        ) || res[0];
        setVillageCode(defVil.villageCode);
      } else {
        setVillages([]);
        setVillageCode("");
      }
    });
    return () => { alive = false; };
  }, [blockId]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!villageCode) return;
    setLoading(true);
    setSearched(true);

    const distObj = UATT_DISTRICTS.find((d) => d.id === distId);
    const blockObj = blocks.find((b) => String(b.id) === String(blockId));
    const vilObj = villages.find((v) => String(v.villageCode) === String(villageCode));

    setCurrentInfo({
      districtName: distObj?.name || "",
      districtTamil: distObj?.tamil_name || "",
      blockName: blockObj?.Block_Name || "",
      blockTamil: blockObj?.tamil_block_name || "",
      villageName: vilObj?.villageName || "",
      villageNameTamil: vilObj?.villageNameTamil || ""
    });

    try {
      const [aao, ao] = await Promise.all([
        fetchAaoDetails(villageCode),
        fetchAoDetails(blockId)
      ]);
      if (aao) {
        setAaoData(aao);
      } else {
        setAaoData(null);
      }
      setAoList(ao || []);
    } catch (err) {
      console.warn("Live fetch error, keeping current", err);
    } finally {
      setLoading(false);
    }
  };

  /* ── Select input shared styling ── */
  const selectStyle = {
    width: "100%",
    height: "44px",
    padding: "0 12px",
    borderRadius: "10px",
    border: `1.5px solid ${NV.borderSoft}`,
    fontSize: "13.5px",
    background: "#FFFFFF",
    color: NV.textDark,
    outline: "none",
    transition: "border-color 0.2s",
  };

  return (
    <div
      className="uatt-live-box"
      style={{
        background: NV.bg,
        border: `1.5px solid ${NV.borderSoft}`,
        borderRadius: NV.cardRadius,
        padding: "0",
        boxShadow: NV.shadow,
        margin: "12px 0 20px",
        overflow: "hidden",
        fontFamily: "'Poppins', 'Hind Madurai', 'Noto Sans Tamil', system-ui, sans-serif"
      }}
    >
      {/* ── Top Header Banner (Namma Vivasayee Green Gradient) ── */}
      <div
        style={{
          background: NV.headerGradient,
          padding: "18px 22px",
          color: "#FFFFFF",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <img
            src={logoFor(base)}
            alt="Namma Vivasayee"
            style={{
              width: "48px", height: "48px", borderRadius: "12px",
              background: "#fff", padding: "2px", objectFit: "contain",
              boxShadow: "0 0 0 2px #ffcf1f, 0 2px 8px rgba(0,0,0,0.2)"
            }}
          />
          <div>
            <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800, letterSpacing: "0.3px", color: "#ffcf1f" }}>
              {isTa
                ? "உழவர் அலுவலர் தொடர்பு (UATT 2.0)"
                : "Farmer Officer Contact (UATT 2.0)"}
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "#00ff7f" }}>
              {isTa
                ? "நம்ம விவசாயீ — நேரலை வேளாண்மை அலுவலர் தகவல்"
                : "Namma Vivasayee — Live Agricultural Officer Details"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Search Selection Form ── */}
      <form
        onSubmit={handleSearch}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr)) auto",
          gap: "14px",
          alignItems: "end",
          background: NV.cardBg,
          padding: "20px 22px",
          margin: "16px 16px 0",
          borderRadius: "14px",
          border: `1px solid ${NV.borderSoft}`,
          boxShadow: NV.shadow
        }}
      >
        {/* District select */}
        <div>
          <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: NV.brand, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            📍 {isTa ? "மாவட்டம்" : "District"}
          </label>
          <select
            value={distId}
            onChange={(e) => setDistId(e.target.value)}
            style={selectStyle}
          >
            {UATT_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {isTa ? (d.tamil_name ? `${d.tamil_name} (${d.name})` : d.name) : d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Block select */}
        <div>
          <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: NV.brand, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            🏛️ {isTa ? "வட்டாரம்" : "Block"}
          </label>
          <select
            value={blockId}
            onChange={(e) => setBlockId(e.target.value)}
            disabled={blocks.length === 0}
            style={{ ...selectStyle, opacity: blocks.length === 0 ? 0.5 : 1 }}
          >
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {isTa ? (b.tamil_block_name ? `${b.tamil_block_name} (${b.Block_Name})` : b.Block_Name) : b.Block_Name}
              </option>
            ))}
          </select>
        </div>

        {/* Village select */}
        <div>
          <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: NV.brand, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            🏡 {isTa ? "கிராமம்" : "Village"}
          </label>
          <select
            value={villageCode}
            onChange={(e) => setVillageCode(e.target.value)}
            disabled={villages.length === 0}
            style={{ ...selectStyle, opacity: villages.length === 0 ? 0.5 : 1 }}
          >
            {villages.map((v) => (
              <option key={v.villageCode} value={v.villageCode}>
                {isTa ? (v.villageNameTamil ? `${v.villageNameTamil} (${v.villageName})` : v.villageName) : v.villageName}
              </option>
            ))}
          </select>
        </div>

        {/* Find Officers Submit Button (Sun Yellow CTA — matching app theme) */}
        <div>
          <button
            type="submit"
            disabled={loading || !villageCode}
            style={{
              height: "44px",
              padding: "0 22px",
              background: loading ? "#B0BEC5" : NV.brand,
              color: "#FFFFFF",
              border: "none",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "13.5px",
              cursor: loading ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              whiteSpace: "nowrap",
              boxShadow: loading ? "none" : "0 3px 12px rgba(10, 107, 61, 0.30)",
              transition: "all 0.2s",
              letterSpacing: "0.3px"
            }}
          >
            <ISearch size={16} />
            {loading ? (isTa ? "தேடுகிறது..." : "Searching...") : (isTa ? "அலுவலர்களை காண்க" : "Find Officers")}
          </button>
        </div>
      </form>

      {/* ── Results Output ── */}
      {searched && (
        <div style={{ padding: "16px 16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* 1. Village Information Header Card */}
          {currentInfo && (
            <div
              style={{
                background: NV.cardBg,
                border: `1px solid ${NV.borderSoft}`,
                borderRadius: "14px",
                padding: "14px 18px",
                boxShadow: NV.shadow
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px", color: NV.brand, fontWeight: 700, fontSize: "13.5px", marginBottom: "8px" }}>
                <span>📍</span>
                <span>{isTa ? "கிராம விவரம்" : "Village Information"}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px", fontSize: "13px" }}>
                <div>
                  <span style={{ color: NV.muted, display: "block", fontSize: "10.5px", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.5px" }}>{isTa ? "மாவட்டம்" : "DISTRICT"}</span>
                  <strong style={{ color: NV.textDark }}>
                    {isTa ? (currentInfo.districtTamil || currentInfo.districtName) : currentInfo.districtName}
                  </strong>
                </div>
                <div>
                  <span style={{ color: NV.muted, display: "block", fontSize: "10.5px", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.5px" }}>{isTa ? "வட்டாரம்" : "BLOCK"}</span>
                  <strong style={{ color: NV.textDark }}>
                    {isTa ? (currentInfo.blockTamil || currentInfo.blockName) : currentInfo.blockName}
                  </strong>
                </div>
                <div>
                  <span style={{ color: NV.muted, display: "block", fontSize: "10.5px", textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.5px" }}>{isTa ? "கிராமம்" : "VILLAGE"}</span>
                  <strong style={{ color: NV.brand }}>
                    {isTa ? (currentInfo.villageNameTamil || currentInfo.villageName) : currentInfo.villageName}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* 2. Next Scheduled Visit Banner (Deep Green) */}
          {aaoData && aaoData.date && (
            <div
              style={{
                background: NV.visitGradient,
                color: "#FFFFFF",
                borderRadius: "14px",
                padding: "18px 22px",
                boxShadow: NV.shadowLg
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.9, fontWeight: 600 }}>
                <span>📅</span>
                <span>{isTa ? "அடுத்த திட்டமிடப்பட்ட வருகை" : "Next Scheduled Visit"}</span>
              </div>
              <div style={{ fontSize: "24px", fontWeight: 800, marginTop: "6px", letterSpacing: "0.5px", color: NV.sun }}>
                {formatVisitDate(aaoData.date, isTa)}
              </div>
              <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", marginTop: "10px", fontSize: "13px", opacity: 0.95 }}>
                <span>🏢 <b>{isTa ? "இடம்" : "Location"}:</b> {isTa && aaoData.tamil_contact_point ? aaoData.tamil_contact_point : aaoData.contact_point}</span>
                {aaoData.headquarter && (
                  <span>🏛️ <b>{isTa ? "தலைமையிடம்" : "HQ"}:</b> {isTa && aaoData.tamil_headquarter ? aaoData.tamil_headquarter : aaoData.headquarter}</span>
                )}
              </div>
            </div>
          )}

          {/* 3. Primary AAO Officer Card (Namma Vivasayee styled) */}
          {aaoData && aaoData.aao_name ? (
            <div
              style={{
                background: NV.cardBg,
                border: `1.5px solid ${NV.borderSoft}`,
                borderRadius: NV.cardRadius,
                padding: "20px",
                boxShadow: NV.shadow
              }}
            >
              <div style={{ display: "flex", gap: "18px", alignItems: "flex-start", flexWrap: "wrap" }}>
                {/* Officer Photo — Green border */}
                <div style={{
                  width: "76px", height: "76px", borderRadius: "50%",
                  overflow: "hidden", border: `3px solid ${NV.brand}`,
                  flexShrink: 0, background: NV.springLight,
                  boxShadow: "0 2px 12px rgba(10, 107, 61, 0.15)"
                }}>
                  <img
                    src={officerPhotoUrl(aaoData.profilePhoto)}
                    alt={aaoData.aao_name}
                    referrerPolicy="no-referrer"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>

                {/* Details */}
                <div style={{ flex: "1 1 240px" }}>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "6px" }}>
                    <span style={{
                      background: NV.badgeBg, color: NV.badgeColor,
                      fontSize: "11px", fontWeight: 700, padding: "3px 10px",
                      borderRadius: "14px", border: `1px solid ${NV.borderSoft}`
                    }}>
                      🌱 {isTa ? "கிராமப் பொறுப்பு அலுவலர்" : "Village Officer (AAO)"}
                    </span>
                    <span style={{
                      background: NV.badgeGovBg, color: NV.badgeGovColor,
                      fontSize: "11px", fontWeight: 700, padding: "3px 10px",
                      borderRadius: "14px", border: "1px solid #fde68a"
                    }}>
                      🏛️ {isTa && aaoData.departmentNameTamil ? aaoData.departmentNameTamil : aaoData.departmentName}
                    </span>
                  </div>

                  <h4 style={{ margin: "2px 0 4px", fontSize: "19px", color: NV.textDark, fontWeight: 800 }}>
                    {isTa && aaoData.tamil_aao_name ? aaoData.tamil_aao_name : aaoData.aao_name}
                  </h4>
                  <p style={{ margin: 0, fontSize: "14px", color: NV.brand, fontWeight: 600 }}>
                    {isTa && aaoData.designationNameTamil ? aaoData.designationNameTamil : aaoData.designationName}
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: NV.muted }}>
                    {isTa && aaoData.departmentNameTamil ? aaoData.departmentNameTamil : aaoData.departmentName}
                  </p>

                  {/* Phone & WhatsApp Actions */}
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "14px" }}>
                    {aaoData.mobile_number && (
                      <a
                        href={`tel:${aaoData.mobile_number}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          background: NV.brand,
                          color: "#FFFFFF",
                          padding: "9px 18px",
                          borderRadius: "22px",
                          fontSize: "13px",
                          fontWeight: 700,
                          textDecoration: "none",
                          boxShadow: "0 3px 10px rgba(10, 107, 61, 0.25)",
                          transition: "transform 0.15s"
                        }}
                      >
                        <IPhone size={15} />
                        <span>{isTa ? "அழைக்க:" : "Call:"} {aaoData.mobile_number}</span>
                      </a>
                    )}

                    {aaoData.mobile_number && (
                      <a
                        href={`https://wa.me/91${aaoData.mobile_number}?text=${encodeURIComponent(
                          `வணக்கம் ${aaoData.aao_name}, ${currentInfo?.villageName || ""} கிராமத்திலிருந்து வேளாண் ஆலோசனை தேவைப்படுகிறது.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          border: "1.5px solid #25d366",
                          color: "#128c7e",
                          padding: "8px 16px",
                          borderRadius: "22px",
                          fontSize: "13px",
                          fontWeight: 700,
                          textDecoration: "none",
                          background: "#f0fdf4"
                        }}
                      >
                        <IWhatsapp size={15} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              padding: "16px 20px", background: "#fff8dc",
              borderRadius: "14px", border: "1px solid #fde68a",
              color: "#92400e", fontSize: "14px",
              boxShadow: NV.shadow
            }}>
              ⚠️ {isTa ? "இந்த கிராமத்திற்கான அலுவலர் தகவல் இன்னும் தளத்தில் பதிவு செய்யப்படவில்லை." : "No officer has been assigned yet for this village in UATT 2.0."}
            </div>
          )}

          {/* 4. Block Officers Section (AO, DYAO, HO) */}
          {aoList && aoList.length > 0 && (
            <div style={{ marginTop: "4px" }}>
              <h4 style={{
                margin: "0 0 12px", fontSize: "15px", color: NV.textDark,
                fontWeight: 700, display: "flex", alignItems: "center", gap: "7px"
              }}>
                <span style={{
                  width: "28px", height: "28px", borderRadius: "8px",
                  background: NV.badgeBg, display: "inline-flex",
                  alignItems: "center", justifyContent: "center", fontSize: "15px"
                }}>🏢</span>
                <span>{isTa ? "வட்டார வேளாண்மை அலுவலர்கள்" : "Block Officers"}</span>
              </h4>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
                {aoList.map((ao, idx) => {
                  const officerName = isTa ? (ao.tamil_name || ao.officer_name) : ao.officer_name;
                  const altName = isTa && ao.tamil_name && ao.officer_name !== ao.tamil_name ? ao.officer_name : (!isTa && ao.tamil_name ? ao.tamil_name : null);
                  return (
                    <div
                      key={idx}
                      style={{
                        background: NV.cardBg,
                        border: `1px solid ${NV.borderSoft}`,
                        borderRadius: "14px",
                        padding: "14px 16px",
                        display: "flex",
                        gap: "12px",
                        alignItems: "center",
                        boxShadow: NV.shadow,
                        transition: "box-shadow 0.2s"
                      }}
                    >
                      <div style={{
                        width: "50px", height: "50px", borderRadius: "50%",
                        overflow: "hidden", border: `2px solid ${NV.spring}`,
                        flexShrink: 0, background: NV.springLight
                      }}>
                        <img
                          src={officerPhotoUrl(ao.profilePhoto)}
                          alt={ao.officer_name}
                          referrerPolicy="no-referrer"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <strong style={{ fontSize: "14px", color: NV.textDark }}>{officerName}</strong>
                          <span style={{
                            background: NV.badgeBg, color: NV.brand,
                            fontSize: "10.5px", fontWeight: 700, padding: "2px 8px",
                            borderRadius: "8px", border: `1px solid ${NV.borderSoft}`
                          }}>
                            {formatDesignation(ao.designation, isTa)}
                          </span>
                        </div>
                        {altName && <small style={{ color: NV.muted, display: "block" }}>{altName}</small>}
                        {ao.mobile_number && (
                          <div style={{ marginTop: "5px" }}>
                            <a href={`tel:${ao.mobile_number}`} style={{
                              fontSize: "12.5px", color: NV.brand,
                              textDecoration: "none", fontWeight: 600
                            }}>
                              📞 {ao.mobile_number}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

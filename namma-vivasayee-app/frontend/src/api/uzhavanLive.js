// Official Tamil Nadu Government Uzhavan Web (TN Agrisnet / UATT 2.0) API Client
// Direct integration with https://www.tnagrisnet.tn.gov.in/people_app/Aao/

export const UATT_DISTRICTS = [
  { id: "30", name: "Ariyalur", tamil_name: "அரியலூர்" },
  { id: "35", name: "Chengalpattu", tamil_name: "செங்கல்பட்டு" },
  { id: "32", name: "Chennai", tamil_name: "சென்னை" },
  { id: "11", name: "Coimbatore", tamil_name: "கோயம்புத்தூர்" },
  { id: "4", name: "Cuddalore", tamil_name: "கடலூர்" },
  { id: "12", name: "Dharmapuri", tamil_name: "தருமபுரி" },
  { id: "22", name: "Dindigul", tamil_name: "திண்டுக்கல்" },
  { id: "10", name: "Erode", tamil_name: "ஈரோடு" },
  { id: "38", name: "Kallakuruchi", tamil_name: "கள்ளக்குறிச்சி" },
  { id: "2", name: "Kancheepuram", tamil_name: "காஞ்சிபுரம்" },
  { id: "29", name: "Kanyakumari", tamil_name: "கன்னியாகுமரி" },
  { id: "15", name: "Karur", tamil_name: "கரூர்" },
  { id: "13", name: "Krishnagiri", tamil_name: "கிருஷ்ணகிரி" },
  { id: "21", name: "Madurai", tamil_name: "மதுரை" },
  { id: "39", name: "Mayiladuthurai", tamil_name: "மயிலாடுதுறை" },
  { id: "19", name: "Nagapattinam", tamil_name: "நாகப்பட்டினம்" },
  { id: "8", name: "Namakkal", tamil_name: "நாமக்கல்" },
  { id: "31", name: "Nilgiris", tamil_name: "நீலகிரி" },
  { id: "16", name: "Perambalur", tamil_name: "பெரம்பலூர்" },
  { id: "20", name: "Pudukkottai", tamil_name: "புதுக்கோட்டை" },
  { id: "25", name: "Ramanathapuram", tamil_name: "ராமநாதபுரம்" },
  { id: "36", name: "Ranipet", tamil_name: "ராணிப்பேட்டை" },
  { id: "9", name: "Salem", tamil_name: "சேலம்" },
  { id: "24", name: "Sivagangai", tamil_name: "சிவகங்கை" },
  { id: "34", name: "Tenkasi", tamil_name: "தென்காசி" },
  { id: "17", name: "Thanjavur", tamil_name: "தஞ்சாவூர்" },
  { id: "23", name: "Theni", tamil_name: "தேனி" },
  { id: "27", name: "Thirunelveli", tamil_name: "திருநெல்வேலி" },
  { id: "37", name: "Thirupathur", tamil_name: "திருப்பத்தூர்" },
  { id: "3", name: "Thiruvallur", tamil_name: "திருவள்ளூர்" },
  { id: "18", name: "Thiruvarur", tamil_name: "திருவாரூர்" },
  { id: "28", name: "Thoothukudi", tamil_name: "தூத்துக்குடி" },
  { id: "33", name: "Tiruppur", tamil_name: "திருப்பூர்" },
  { id: "7", name: "Tiruvannamalai", tamil_name: "திருவண்ணாமலை" },
  { id: "14", name: "Trichy", tamil_name: "திருச்சி" },
  { id: "6", name: "Vellore", tamil_name: "வேலூர்" },
  { id: "5", name: "Villupuram", tamil_name: "விழுப்புரம்" },
  { id: "26", name: "Virudhunagar", tamil_name: "விருதுநகர்" }
];

const BASE_URL = "https://www.tnagrisnet.tn.gov.in/people_app/Aao";

export function officerPhotoUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `https://www.tnagrisnet.tn.gov.in/uattII/agri_api/${path.replace(/^\//, "")}`;
}

async function postAgrisnet(endpoint) {
  try {
    const res = await fetch(`${BASE_URL}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn("Agrisnet live request failed:", endpoint, err);
    return null;
  }
}

export async function fetchBlocks(districtId) {
  const data = await postAgrisnet(`getBlocks/${districtId}`);
  if (Array.isArray(data)) return data;
  return [];
}

export async function fetchVillages(blockId) {
  const data = await postAgrisnet(`getVillages/${blockId}`);
  if (Array.isArray(data)) return data;
  return [];
}

export async function fetchAaoDetails(villageCode) {
  const data = await postAgrisnet(`aao_details/${villageCode}`);
  if (data && data.mapped !== false && data.aao_name) return data;
  return null;
}

export async function fetchAoDetails(blockId) {
  const data = await postAgrisnet(`ao_details/${blockId}`);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return [data];
  return [];
}

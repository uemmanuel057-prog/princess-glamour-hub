// Public brand settings. Safe to import in client components.

export const site = {
  name: "Princess Glamour Hub",
  tagline: "Stay Glam, Stay Golden",
  description:
    "Accessible luxury fashion in Nigeria: clothing, gowns, bags, shoes, watches and accessories. Nationwide delivery from Bayelsa & Aba.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "2349018166066",
  phones: (process.env.NEXT_PUBLIC_PHONE_NUMBERS || "09018166066,08077446993")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean),
  locations: [
    { name: "Bayelsa office", area: "Yenagoa, Bayelsa State" },
    { name: "Aba office", area: "Aba, Abia State" },
  ],
  announcement: "Nationwide delivery from Bayelsa & Aba · Order easily on WhatsApp",
  socials: {
    instagram: "",
    tiktok: "",
    facebook: "",
  },
};

/** 09018166066 → "0901 816 6066" */
export function formatPhone(p: string) {
  const d = p.replace(/\D/g, "");
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : p;
}

/** 09018166066 → "+2349018166066" for tel: links */
export function telHref(p: string) {
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? `tel:+234${d.slice(1)}` : `tel:+${d}`;
}

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River",
  "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT - Abuja", "Gombe", "Imo", "Jigawa", "Kaduna",
  "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

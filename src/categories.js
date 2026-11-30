// Order inahesabika: rule ya kwanza inayolingana ndiyo inashinda.
const RULES = [
  { category: "Uhamisho", keywords: ["tips-"] },                                  // kutuma kwenda mtandao mwingine
  { category: "Ada/Huduma", keywords: ["songesha", "m-pesa ada"] },               // makato ya huduma
  { category: "Umeme/Maji", keywords: ["luku", "tanesco", "dawasa", "dawasco"] },
  { category: "Chakula", keywords: ["mama ntilie", "restaurant", "hotel", "supermarket", "cafe"] },
  { category: "Usafiri", keywords: ["uber", "bolt", "daladala", "bodaboda", "fuel", "petrol"] },
  { category: "Intaneti/Simu", keywords: ["vodacom", "halotel", "bundle", "airtime"] },
];

export function categorize(entry) {
  if (entry.type === "received" || entry.type === "deposit") return "Mapato";
  if (entry.type === "withdraw") return "Cash";

  const party = entry.party.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((k) => party.includes(k))) return rule.category;
  }
  return "Nyingine";
}

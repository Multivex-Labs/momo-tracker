const RULES = [
  { category: "Umeme/Maji", keywords: ["luku", "tanesco", "dawasa", "dawasco"] },
  { category: "Chakula", keywords: ["mama ntilie", "restaurant", "hotel", "supermarket", "cafe"] },
  { category: "Usafiri", keywords: ["uber", "bolt", "daladala", "bodaboda", "fuel", "petrol"] },
  { category: "Intaneti/Simu", keywords: ["vodacom", "airtel", "tigo", "halotel", "bundle"] },
];

export function categorize(entry) {
  if (entry.type === "received") return "Mapato";
  if (entry.type === "withdraw") return "Cash";

  const party = entry.party.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((k) => party.includes(k))) return rule.category;
  }
  return "Nyingine";
}

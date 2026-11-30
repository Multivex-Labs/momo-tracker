// Muhtasari wa matumizi kwa category
export function summarize(entries) {
  const byCategory = {};
  let income = 0;
  let spent = 0;

  for (const e of entries) {
    if (e.category === "Mapato") {
      income += e.amount;
      continue;
    }
    const cost = e.amount + e.fee;
    spent += cost;
    byCategory[e.category] = (byCategory[e.category] || 0) + cost;
  }

  return { income, spent, net: income - spent, byCategory };
}

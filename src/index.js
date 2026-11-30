import { readFileSync } from "node:fs";
import { parseSms } from "./parser.js";
import { categorize } from "./categories.js";
import { summarize } from "./summary.js";

// Tumia faili uliyotoa kwenye command line, au samples/sms.txt kwa default
const file = process.argv[2] || "samples/sms.txt";
const lines = readFileSync(file, "utf8")
  .split(/\n+/)
  .map((l) => l.trim())
  .filter(Boolean);

const entries = [];
const unmatched = [];

for (const line of lines) {
  const parsed = parseSms(line);
  if (parsed) entries.push({ ...parsed, category: categorize(parsed) });
  else unmatched.push(line);
}

console.log(`SMS zote: ${lines.length} | Zimetambulika: ${entries.length} | Hazijatambulika: ${unmatched.length}\n`);

if (entries.length > 0) {
  console.table(
    entries.map(({ type, amount, party, fee, category }) => ({ type, amount, party, fee, category }))
  );

  const s = summarize(entries);
  const fmt = (n) => `TSh ${n.toLocaleString()}`;

  console.log(`\nMapato:    ${fmt(s.income)}`);
  console.log(`Matumizi:  ${fmt(s.spent)}`);
  console.log(`Baki:      ${fmt(s.net)}`);
  console.log("\nMatumizi kwa category:");
  for (const [cat, total] of Object.entries(s.byCategory)) {
    console.log(`  ${cat.padEnd(14)} ${fmt(total)}`);
  }
}

if (unmatched.length > 0) {
  console.log("\n--- SMS ZISIZOTAMBULIKA (rekebisha regex au zituma kwa Claude baada ya kusafisha) ---");
  unmatched.forEach((l, i) => console.log(`${i + 1}. ${l}`));
}

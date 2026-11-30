import { readFileSync } from "node:fs";
import { parseMany } from "./parser.js";
import { categorize } from "./categories.js";
import { summarize } from "./summary.js";

// Tumia faili uliyotoa kwenye command line, au samples/sms.txt kwa default
const file = process.argv[2] || "samples/sms.txt";
const text = readFileSync(file, "utf8");

const entries = parseMany(text).map((e) => ({ ...e, category: categorize(e) }));

if (entries.length === 0) {
  console.log("Hakuna SMS iliyotambulika. Angalia format ya samples au patterns za parser.");
  process.exit(0);
}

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

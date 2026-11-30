#!/usr/bin/env bash
# Wiki 1b: ripoti ya SMS zisizotambulika + sanitize tool
# Matumizi (ndani ya folder momo-tracker):  bash update-1b.sh
set -e

# ---------- src/index.js (imebadilika) ----------
cat > src/index.js << 'EOF'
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
EOF

# ---------- src/sanitize.js (mpya) ----------
cat > src/sanitize.js << 'EOF'
// Inaficha namba za simu na transaction IDs kwenye SMS halisi.
// Matumizi: node src/sanitize.js samples/real-1.txt
// Inaprint matokeo kwenye screen; nakili kutoka hapo. HAIBADILISHI faili asili.
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Matumizi: node src/sanitize.js <faili>");
  process.exit(1);
}

const PHONE = /(?:\+?255|\b0)\d{9}\b/g;                                // namba za simu
const TXN = /\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{8,12}\b/g;    // mf. QK12ABC345
const ACCOUNT = /\b\d{10,}\b/g;                                         // namba ndefu (akaunti, kumbukumbu)

const clean = readFileSync(file, "utf8")
  .split(/\n/)
  .map((line) =>
    line
      .replace(PHONE, "0700000000")
      .replace(TXN, "TXN0000000")
      .replace(ACCOUNT, "0000000000")
  )
  .join("\n");

console.log(clean);
console.error("\n[!] Majina ya watu HAYAJAFichwa. Yabadilishe mwenyewe (mf. Juma -> Mtu A) kabla ya kuzituma popote.");
EOF

# ---------- package.json: ongeza script ----------
npm pkg set scripts.sanitize="node src/sanitize.js"

echo ""
echo "Tayari. Jaribu:"
echo "  npm start samples/real-1.txt"
echo "  npm run sanitize samples/real-1.txt"

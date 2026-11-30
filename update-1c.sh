#!/usr/bin/env bash
# Wiki 1c: parser inayosoma format halisi za M-Pesa (Vodacom Tanzania)
# Matumizi (ndani ya folder momo-tracker):  bash update-1c.sh
set -e

if [ ! -f src/parser.js ]; then
  echo "Hitilafu: endesha script hii ndani ya folder momo-tracker."
  exit 1
fi

# ---------- src/parser.js ----------
cat > src/parser.js << 'EOF'
// Parser ya SMS za Mobile Money (M-Pesa, Tigo Pesa, Airtel Money)
// Patterns za kwanza ni format halisi za M-Pesa; za mwisho ni format za mfano/za zamani.

const AMT = "([\\d,]+(?:\\.\\d+)?)";
const DATE_STOP = "\\s+\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}";
const PHONE = "(?:\\s+\\d{9,12})?";

const PATTERNS = [
  {
    // "... umeweka Tsh2,000.00 kwa JINA Salio lako ni ..."  (cash-in kwa wakala)
    type: "deposit",
    regex: new RegExp(`umeweka\\s+tsh\\s*${AMT}\\s+kwa\\s+(.+?)\\s+salio`, "i"),
  },
  {
    // "Tsh152.00 imetolewa kwenye akaunti yako ... kama malipo ya huduma ya M-Pesa Songesha."
    type: "bill",
    regex: new RegExp(
      `tsh\\s*${AMT}\\s+imetolewa\\s+kwenye\\s+akaunti.*?kama\\s+malipo\\s+ya\\s+(?:huduma\\s+ya\\s+)?(.+?)(?:\\.|$)`,
      "i"
    ),
  },
  {
    // "Tsh500.00 imetumwa kwa VODACOM-BUNDLES tarehe ..."  /  "imetumwa kwa 2557... - JINA Tarehe ..."
    type: "sent",
    regex: new RegExp(`tsh\\s*${AMT}\\s+imetumwa\\s+kwa\\s+(.+?)(?:\\s+(?:kwenye|tarehe|saa)\\b|\\.|$)`, "i"),
  },
  {
    type: "bill",
    regex: new RegExp(
      `(?:umelipa|you have paid)\\s+tsh\\s*${AMT}\\s+(?:kwa|to)\\s+(.+?)(?:${DATE_STOP}|\\s+kwa\\s+ada|\\s+tarehe|\\.|$)`,
      "i"
    ),
  },
  {
    type: "sent",
    regex: new RegExp(`(?:umetuma|you have sent)\\s+tsh\\s*${AMT}\\s+(?:kwa|to)\\s+(.+?)${PHONE}(?:\\.|$)`, "i"),
  },
  {
    type: "received",
    regex: new RegExp(
      `(?:umepokea|you have received)\\s+tsh\\s*${AMT}\\s+(?:kutoka kwa|kutoka|from)\\s+(.+?)${PHONE}(?:\\.|$)`,
      "i"
    ),
  },
  {
    type: "withdraw",
    regex: new RegExp(
      `(?:umetoa|you have withdrawn)\\s+tsh\\s*${AMT}\\s+(?:kwa wakala|kwa|from agent|from)?\\s*(.+?)(?:\\.|$)`,
      "i"
    ),
  },
];

const FEE_PATTERNS = [
  new RegExp(`jumla\\s+ya\\s+ada\\s+tsh\\s*${AMT}`, "i"), // "Jumla ya Ada Tsh130.00"
  new RegExp(`ada\\s+jumla\\s+tsh\\s*${AMT}`, "i"),       // "Ada Jumla Tsh70.00"
  new RegExp(`ada\\s+ya\\s+tsh\\s*${AMT}`, "i"),          // "kwa ada ya Tsh2,600"
  new RegExp(`(?:ada|fee)\\s*:?\\s*tsh\\s*${AMT}`, "i"),  // "Ada TSh 700" / "Fee TSh 300"
];

const BALANCE_PATTERNS = [
  new RegExp(`salio[^.]*?\\bni\\s+tsh\\s*${AMT}`, "i"),   // "Salio lako ni Tsh..." / "Salio lako la M-Pesa ni Tsh..."
  new RegExp(`balance(?:\\s+is)?\\s*:?\\s*tsh\\s*${AMT}`, "i"),
];

function toNumber(str) {
  // "2,339.00" -> 2339, "1,500.50" -> 1500.5
  return Number(str.replace(/,/g, ""));
}

function firstMatch(text, regexes) {
  for (const r of regexes) {
    const m = text.match(r);
    if (m) return toNumber(m[1]);
  }
  return null;
}

function extractDate(text) {
  // "21/9/26" -> "2026-09-21" (siku/mwezi/mwaka)
  const m = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (!m) return null;
  const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  return `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

function cleanParty(party) {
  return party
    .replace(/^\+?\d{9,13}\s*-\s*/, "") // "2557xxxxxxxx - JINA" -> "JINA"
    .replace(/\s+/g, " ")
    .trim();
}

export function parseSms(text) {
  if (typeof text !== "string" || !text.trim()) return null;

  // Ondoa transaction ID mwanzoni (mf. "AB12CD34EF Imethibitishwa ...")
  const clean = text.trim().replace(/^[A-Z0-9]{8,12}\s+(?=imethibitishwa)/i, "");

  for (const p of PATTERNS) {
    const m = clean.match(p.regex);
    if (m) {
      return {
        type: p.type,
        amount: toNumber(m[1]),
        party: cleanParty(m[2]),
        fee: firstMatch(clean, FEE_PATTERNS) ?? 0,
        balance: firstMatch(clean, BALANCE_PATTERNS),
        date: extractDate(clean),
        raw: text.trim(),
      };
    }
  }
  return null; // SMS haijatambulika
}

export function parseMany(text) {
  return text
    .split(/\n+/)
    .map((line) => parseSms(line))
    .filter(Boolean);
}
EOF

# ---------- src/categories.js ----------
cat > src/categories.js << 'EOF'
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
EOF

# ---------- tests/parser.test.js ----------
cat > tests/parser.test.js << 'EOF'
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSms, parseMany } from "../src/parser.js";
import { categorize } from "../src/categories.js";

// ----- Format za mfano (za zamani) -----

test("inasoma SMS ya kutuma pesa", () => {
  const r = parseSms("Umetuma TSh 20,000 kwa Juma 0712345678. Ada TSh 700. Salio lako ni TSh 85,000.");
  assert.equal(r.type, "sent");
  assert.equal(r.amount, 20000);
  assert.equal(r.party, "Juma");
  assert.equal(r.fee, 700);
  assert.equal(r.balance, 85000);
});

test("inasoma SMS ya kupokea pesa", () => {
  const r = parseSms("Umepokea TSh 50,000 kutoka kwa Asha. Salio lako ni TSh 135,000.");
  assert.equal(r.type, "received");
  assert.equal(r.amount, 50000);
  assert.equal(r.party, "Asha");
});

test("inasoma SMS ya malipo ya bili", () => {
  const r = parseSms("Umelipa TSh 35,000 kwa LUKU. Salio lako ni TSh 100,000.");
  assert.equal(r.type, "bill");
  assert.equal(categorize(r), "Umeme/Maji");
});

test("inasoma SMS ya Kiingereza", () => {
  const r = parseSms("You have sent TSh 5,000 to Bolt. Fee TSh 300. Balance is TSh 53,500.");
  assert.equal(r.type, "sent");
  assert.equal(r.amount, 5000);
  assert.equal(r.fee, 300);
  assert.equal(r.balance, 53500);
});

test("inarudisha null kwa SMS isiyojulikana", () => {
  assert.equal(parseSms("Karibu Vodacom, pata bundle leo!"), null);
});

test("parseMany inasoma mistari mingi", () => {
  const text = "Umepokea TSh 1,000 kutoka kwa Asha.\n\nUmelipa TSh 500 kwa LUKU.";
  assert.equal(parseMany(text).length, 2);
});

// ----- Format halisi za M-Pesa (data ya kubuni, muundo halisi) -----

test("M-Pesa: kuweka pesa kwa wakala (cash-in)", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa mnamo 18/9/26, 6:06 PM umeweka Tsh2,000.00 kwa MTU A Salio lako ni Tsh2,339.00. Tuma au pokea pesa kutoka nchi 200."
  );
  assert.equal(r.type, "deposit");
  assert.equal(r.amount, 2000);
  assert.equal(r.party, "MTU A");
  assert.equal(r.balance, 2339);
  assert.equal(r.date, "2026-09-18");
  assert.equal(categorize(r), "Mapato");
});

test("M-Pesa: bundles za Vodacom", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa. Tsh500.00 imetumwa kwa VODACOM-BUNDLES tarehe 21/9/26 saa 6:44 PM. Salio lako la M-Pesa ni Tsh1,839.00."
  );
  assert.equal(r.type, "sent");
  assert.equal(r.amount, 500);
  assert.equal(r.party, "VODACOM-BUNDLES");
  assert.equal(r.balance, 1839);
  assert.equal(r.date, "2026-09-21");
  assert.equal(categorize(r), "Intaneti/Simu");
});

test("M-Pesa: kutuma kwa mtu (namba - jina) na ada", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa Tsh6,000.00 imetumwa kwa 255700000000 - MTU B Tarehe 28/9/26 saa 5:36 PM Jumla ya Ada Tsh130.00 (M-Pesa Ada Tsh130.00 + TOZO ya Serikali Tsh0.00). Salio lako ni Tsh63,609.00."
  );
  assert.equal(r.type, "sent");
  assert.equal(r.amount, 6000);
  assert.equal(r.party, "MTU B");
  assert.equal(r.fee, 130);
  assert.equal(r.balance, 63609);
});

test("M-Pesa: kutuma kwenda Airtel Money (TIPS) ni Uhamisho, si Intaneti/Simu", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa. Tsh2,000.00 imetumwa kwa TIPS-AIRTELMONEY kwenye akaunti namba 111222333 tarehe 29/11/26 saa 1:35 PM Ada Jumla Tsh70.00 (M-Pesa Ada Tsh70.00 + TOZO ya Serikali Tsh0.00). Salio lako la M-Pesa ni Tsh24,827.00."
  );
  assert.equal(r.party, "TIPS-AIRTELMONEY");
  assert.equal(r.fee, 70);
  assert.equal(r.balance, 24827);
  assert.equal(categorize(r), "Uhamisho");
});

test("M-Pesa: makato ya huduma (Songesha)", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa. Tsh152.00 imetolewa kwenye akaunti yako ya M-Pesa tarehe 4/10/26 saa 2:10 PM kama malipo ya huduma ya M-Pesa Songesha. Salio lako jipya la M-Pesa ni Tsh2,848.00."
  );
  assert.equal(r.type, "bill");
  assert.equal(r.amount, 152);
  assert.equal(r.party, "M-Pesa Songesha");
  assert.equal(r.balance, 2848);
  assert.equal(categorize(r), "Ada/Huduma");
});

test("M-Pesa: malipo ya duka (Lipa) yenye ada, jina halichukui tarehe", () => {
  const r = parseSms(
    "AB12CD34EF Imethibitishwa. Umelipa Tsh225,000.00 kwa LIPA DUKA LA MFANO 26/9/26 12:10 PM kwa ada ya Tsh2,600.00. Salio lako ni Tsh10,000.00."
  );
  assert.equal(r.amount, 225000);
  assert.equal(r.party, "LIPA DUKA LA MFANO");
  assert.equal(r.fee, 2600);
  assert.equal(r.date, "2026-09-26");
});
EOF

# ---------- samples/sms.txt: ongeza mifano ya kubuni ya format halisi ----------
cat >> samples/sms.txt << 'EOF'
AB12CD34EF Imethibitishwa mnamo 18/9/26, 6:06 PM umeweka Tsh2,000.00 kwa MTU A Salio lako ni Tsh2,339.00. Tuma au pokea pesa kutoka nchi 200.
AB12CD34EF Imethibitishwa. Tsh500.00 imetumwa kwa VODACOM-BUNDLES tarehe 21/9/26 saa 6:44 PM. Salio lako la M-Pesa ni Tsh1,839.00.
AB12CD34EF Imethibitishwa Tsh6,000.00 imetumwa kwa 255700000000 - MTU B Tarehe 28/9/26 saa 5:36 PM Jumla ya Ada Tsh130.00 (M-Pesa Ada Tsh130.00 + TOZO ya Serikali Tsh0.00). Salio lako ni Tsh63,609.00.
EOF

# ---------- sanitize: shika pia namba za akaunti za tarakimu 9 ----------
if [ -f src/sanitize.js ]; then
  sed -i 's/{10,}/{9,}/' src/sanitize.js
fi

echo ""
echo "Tayari. Jaribu:"
echo "  npm test"
echo "  npm start samples/real-1.txt"

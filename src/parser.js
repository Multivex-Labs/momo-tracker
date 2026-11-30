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

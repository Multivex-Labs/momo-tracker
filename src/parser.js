// Parser ya SMS za Mobile Money (M-Pesa, Tigo Pesa, Airtel Money)
// Patterns zinasoma Kiswahili na Kiingereza. Rekebisha ziendane na SMS zako halisi.

const AMT = "([\\d,\\.]+)";
const PHONE = "(?:\\s+\\d{9,12})?";

const PATTERNS = [
  {
    type: "sent",
    regex: new RegExp(`(?:umetuma|you have sent)\\s+tsh\\s*${AMT}\\s+(?:kwa|to)\\s+(.+?)${PHONE}(?:\\.|$)`, "i"),
  },
  {
    type: "received",
    regex: new RegExp(`(?:umepokea|you have received)\\s+tsh\\s*${AMT}\\s+(?:kutoka kwa|kutoka|from)\\s+(.+?)${PHONE}(?:\\.|$)`, "i"),
  },
  {
    type: "withdraw",
    regex: new RegExp(`(?:umetoa|you have withdrawn)\\s+tsh\\s*${AMT}\\s+(?:kwa wakala|kwa|from agent|from)?\\s*(.+?)(?:\\.|$)`, "i"),
  },
  {
    type: "bill",
    regex: new RegExp(`(?:umelipa|you have paid)\\s+tsh\\s*${AMT}\\s+(?:kwa|to)\\s+(.+?)(?:\\.|$)`, "i"),
  },
];

function toNumber(str) {
  // "20,000" -> 20000, "1,500.50" -> 1500.5
  return Number(str.replace(/,/g, "").replace(/\.$/, ""));
}

function extractBalance(text) {
  const m = text.match(/(?:salio(?:\s+lako)?(?:\s+ni)?|balance(?:\s+is)?)\s*:?\s*tsh\s*([\d,\.]+)/i);
  return m ? toNumber(m[1]) : null;
}

function extractFee(text) {
  const m = text.match(/(?:ada|fee)\s*:?\s*tsh\s*([\d,\.]+)/i);
  return m ? toNumber(m[1]) : 0;
}

export function parseSms(text) {
  if (typeof text !== "string" || !text.trim()) return null;

  for (const p of PATTERNS) {
    const m = text.match(p.regex);
    if (m) {
      return {
        type: p.type,
        amount: toNumber(m[1]),
        party: m[2].trim(),
        fee: extractFee(text),
        balance: extractBalance(text),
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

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

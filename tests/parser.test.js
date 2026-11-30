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

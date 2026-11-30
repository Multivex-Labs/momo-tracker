import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSms, parseMany } from "../src/parser.js";
import { categorize } from "../src/categories.js";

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

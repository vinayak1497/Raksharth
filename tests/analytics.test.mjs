import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expectedValue,
  breakEven,
  operatingProfit,
  forecast,
  csv,
} from "../lib/analytics.mjs";
import { generate, validateTopic, localTopic } from "../lib/provider.mjs";
test("Economic value uses documented probabilities and unconditional acquisition costs", () => {
  assert.equal(expectedValue(900000, 5000, 10000), 440000);
  assert.equal(expectedValue(900000, null, 10000), null);
  assert.equal(expectedValue(-101, 5000, 0), -51);
  assert.throws(() => expectedValue(10, 10001, 0));
});
test("Break-even rounds upward, handles zero and negative unit margin", () => {
  assert.equal(breakEven(10001, 2500), 5);
  assert.equal(breakEven(100, 0), null);
  assert.equal(breakEven(100, -1), null);
  assert.equal(operatingProfit(3000, null), null);
  assert.equal(operatingProfit(3000, 1000), 2000);
});
test("Delayed receipts do not enter earlier forecast horizons", () => {
  const rows = forecast(
    700000,
    [
      { date: "2026-12-08", amount: -400000 },
      { date: "2026-12-20", amount: 1000000 },
    ],
    "2026-12-07",
    7,
  );
  assert.equal(rows.at(-1).balance, 300000);
  assert.equal(forecast(null, [], "2026-12-07", 1)[0].balance, null);
});
test("CSV quotes text and neutralizes spreadsheet expressions", () =>
  assert.equal(csv([["=1+1", 'a"b']]), '"\'=1+1","a""b"'));
test("Read-only model guard rejects invented fields and unsupported actions", async () => {
  assert.equal(validateTopic({ topic: "cash" }), "cash");
  assert.throws(() => validateTopic({ topic: "cash", balance: "99999" }));
  assert.throws(() => validateTopic({ topic: "send payment" }));
  assert.equal(localTopic("Which invoices are unpaid?"), "receivables");
  await assert.rejects(generate("x", { AI_PROVIDER: "deterministic" }));
});

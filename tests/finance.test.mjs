import test from "node:test";
import assert from "node:assert/strict";
import { assessOpportunity } from "../finance.mjs";

const viableOrder = {
  name: "Cafe aprons",
  units: 120,
  price: 800,
  variableCost: 430,
  fixedCost: 5400,
  advancePercent: 50,
  paymentDays: 14,
  availableCash: 35000,
};

test("calculates revenue, contribution, margin, advance and working capital need", () => {
  const result = assessOpportunity(viableOrder);
  assert.equal(result.revenue, 96000);
  assert.equal(result.totalCost, 57000);
  assert.equal(result.contribution, 39000);
  assert.equal(result.contributionMargin, 39000 / 96000);
  assert.equal(result.advance, 48000);
  assert.equal(result.upfrontCashNeed, 9000);
  assert.equal(result.cashGap, 0);
  assert.equal(result.risk, "healthy");
});

test("flags a cash gap before recommending acceptance", () => {
  const result = assessOpportunity({ ...viableOrder, advancePercent: 0, availableCash: 10000 });
  assert.equal(result.upfrontCashNeed, 57000);
  assert.equal(result.cashGap, 47000);
  assert.equal(result.recommendation, "Reduce the cash gap before accepting");
  assert.equal(result.risk, "review");
});

test("flags loss-making orders and payment terms beyond 30 days", () => {
  const loss = assessOpportunity({ ...viableOrder, price: 400 });
  assert.equal(loss.contribution, -9000);
  assert.equal(loss.recommendation, "Rework the price or costs");
  const slowPayment = assessOpportunity({ ...viableOrder, paymentDays: 45 });
  assert.equal(slowPayment.risk, "review");
  assert.equal(slowPayment.recommendation, "Review terms before accepting");
});

test("rejects incomplete or out-of-range input", () => {
  assert.throws(() => assessOpportunity({ ...viableOrder, units: 0 }), /units/);
  assert.throws(() => assessOpportunity({ ...viableOrder, advancePercent: 101 }), /advancePercent/);
  assert.throws(() => assessOpportunity({ ...viableOrder, variableCost: -1 }), /variableCost/);
  assert.throws(() => assessOpportunity({ ...viableOrder, name: " " }), /name/);
});

const numericFields = [
  "units",
  "price",
  "variableCost",
  "fixedCost",
  "advancePercent",
  "paymentDays",
  "availableCash",
];

export function assessOpportunity(input) {
  for (const field of numericFields) {
    if (!Number.isFinite(input[field]) || input[field] < 0) {
      throw new RangeError(`${field} must be a non-negative number`);
    }
  }
  if (!Number.isInteger(input.units) || input.units < 1) {
    throw new RangeError("units must be a positive whole number");
  }
  if (!Number.isInteger(input.paymentDays)) {
    throw new RangeError("paymentDays must be a whole number");
  }
  if (input.advancePercent > 100) {
    throw new RangeError("advancePercent cannot exceed 100");
  }
  if (typeof input.name !== "string" || !input.name.trim()) {
    throw new RangeError("name is required");
  }

  const revenue = input.units * input.price;
  const variableTotal = input.units * input.variableCost;
  const totalCost = variableTotal + input.fixedCost;
  const contribution = revenue - totalCost;
  const contributionMargin = revenue > 0 ? contribution / revenue : 0;
  const advance = revenue * input.advancePercent / 100;
  const upfrontCashNeed = Math.max(0, totalCost - advance);
  const cashGap = Math.max(0, upfrontCashNeed - input.availableCash);

  let recommendation;
  if (contribution <= 0) {
    recommendation = "Rework the price or costs";
  } else if (cashGap > 0) {
    recommendation = "Reduce the cash gap before accepting";
  } else if (contributionMargin < 0.2 || input.paymentDays > 30) {
    recommendation = "Review terms before accepting";
  } else {
    recommendation = "Financially feasible — review and approve";
  }

  const risk = contribution <= 0 || cashGap > 0 || contributionMargin < 0.2 || input.paymentDays > 30
    ? "review"
    : "healthy";

  return {
    revenue,
    variableTotal,
    totalCost,
    contribution,
    contributionMargin,
    advance,
    upfrontCashNeed,
    cashGap,
    recommendation,
    risk,
    explanation: [
      `Revenue: ${input.units} units × ₹${input.price.toFixed(2)} = ₹${revenue.toFixed(2)}.`,
      `Estimated order cost: (₹${input.variableCost.toFixed(2)} × ${input.units}) + ₹${input.fixedCost.toFixed(2)} = ₹${totalCost.toFixed(2)}.`,
      `Contribution: revenue − order cost = ₹${contribution.toFixed(2)} (${(contributionMargin * 100).toFixed(1)}%).`,
      `After the ${input.advancePercent}% advance, estimated upfront cash need is ₹${upfrontCashNeed.toFixed(2)}; available cash is ₹${input.availableCash.toFixed(2)}${cashGap > 0 ? `, leaving a ₹${cashGap.toFixed(2)} gap` : ", so the stated cash covers it"}.`,
      `Remaining payment is due ${input.paymentDays} days after delivery.`,
    ],
  };
}

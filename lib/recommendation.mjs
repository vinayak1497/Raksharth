const actions = {
  review:
    "Review the owner approval and remaining commitments before accepting.",
  compare: "Compare the estimate with other open opportunities.",
  terms: "Test revised payment terms in the simulator.",
  collect: "Record any received advance before reassessing.",
  fill: "Complete missing cost and cash inputs.",
  revise: "Review pricing, scope and direct costs.",
  stock: "Review available stock and production capacity.",
  create: "Create an opportunity with its selling price and estimated costs.",
  forecast: "Review the dates and assumptions in the cash forecast.",
  invoices: "Open unpaid invoices to review due dates.",
  ledger: "Review the dated transactions and their order links.",
};
export function allowedActions(topic, classification) {
  if (topic === "cash") return ["forecast"];
  if (topic === "receivables") return ["invoices"];
  if (topic === "expenses") return ["ledger"];
  return (
    {
      Feasible: ["review", "compare"],
      "Feasible with conditions": ["terms", "collect"],
      "Financially infeasible": ["revise"],
      "Operationally constrained": ["stock"],
      "Insufficient information": ["fill"],
    }[classification] || ["create"]
  );
}
export function verifiedAction(result, allowed) {
  if (
    !result ||
    Object.keys(result).length !== 1 ||
    !allowed.includes(result.action)
  )
    throw Error("Unsupported next action");
  return actions[result.action];
}

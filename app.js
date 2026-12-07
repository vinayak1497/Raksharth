import { assessOpportunity } from "./finance.mjs";

const form = document.querySelector("#opportunity-form");
const result = document.querySelector("#result");
const approvalDialog = document.querySelector("#approval-dialog");
let latestAssessment;

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function readForm() {
  const data = new FormData(form);
  return {
    name: String(data.get("name")).trim(),
    units: Number(data.get("units")),
    price: Number(data.get("price")),
    variableCost: Number(data.get("variableCost")),
    fixedCost: Number(data.get("fixedCost")),
    advancePercent: Number(data.get("advancePercent")),
    paymentDays: Number(data.get("paymentDays")),
    availableCash: Number(data.get("availableCash")),
  };
}

function renderAssessment(assessment) {
  const recommendationClass = assessment.risk === "healthy" ? "result-healthy" : "result-review";
  result.innerHTML = `
    <div class="result-top"><div><div class="eyebrow">YOUR FEASIBILITY SNAPSHOT</div><h3>${escapeHtml(assessment.recommendation)}</h3></div><span class="status ${assessment.risk === "healthy" ? "status-green" : "status-amber"}">${assessment.risk === "healthy" ? "Healthy" : "Needs review"}</span></div>
    <div class="result-metrics">
      <div><span>Estimated revenue</span><strong>${currency.format(assessment.revenue)}</strong></div>
      <div><span>Estimated order cost</span><strong>${currency.format(assessment.totalCost)}</strong></div>
      <div><span>Contribution</span><strong class="${assessment.contribution >= 0 ? "positive" : "negative"}">${currency.format(assessment.contribution)}</strong></div>
      <div><span>Contribution margin</span><strong>${(assessment.contributionMargin * 100).toFixed(1)}%</strong></div>
      <div><span>Cash needed upfront</span><strong>${currency.format(assessment.upfrontCashNeed)}</strong></div>
      <div><span>Cash gap</span><strong class="${assessment.cashGap > 0 ? "negative" : "positive"}">${currency.format(assessment.cashGap)}</strong></div>
    </div>
    <details class="reasoning"><summary>How this was calculated <span>＋</span></summary><ol>${assessment.explanation.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ol><p>Deterministic estimate from your inputs; no AI-generated figures. This does not account for tax, existing liabilities, or unlisted costs.</p></details>
    <div class="result-actions"><span>Nothing is committed without your approval.</span><button class="button ${recommendationClass}" id="approval-button">Review &amp; approve <span>→</span></button></div>`;
  result.hidden = false;
  document.querySelector("#approval-button").addEventListener("click", openApproval);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function openApproval() {
  if (!latestAssessment) return;
  document.querySelector("#approval-copy").textContent =
    `${latestAssessment.name}: estimated contribution ${currency.format(latestAssessment.contribution)}. ${latestAssessment.recommendation}. Confirm costs, cash availability and payment terms yourself.`;
  approvalDialog.showModal();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  try {
    latestAssessment = { ...assessOpportunity(readForm()), name: readForm().name };
    renderAssessment(latestAssessment);
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    result.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
    result.hidden = false;
  }
});

document.querySelector("#cancel-approval").addEventListener("click", () => approvalDialog.close());
document.querySelector("#confirm-approval").addEventListener("click", () => {
  approvalDialog.close();
  document.querySelector("#approval-copy").textContent = "Reviewed. No order has been placed.";
  approvalDialog.showModal();
  document.querySelector("#confirm-approval").textContent = "Done";
  document.querySelector("#confirm-approval").onclick = () => {
    approvalDialog.close();
    document.querySelector("#confirm-approval").textContent = "Mark reviewed";
    document.querySelector("#confirm-approval").onclick = null;
  };
});

document.querySelector("#new-opportunity").addEventListener("click", () => {
  document.querySelector("#evaluate").scrollIntoView({ behavior: "smooth" });
  document.querySelector('[name="name"]').focus({ preventScroll: true });
});
document.querySelector("#insight-action").addEventListener("click", () => {
  document.querySelector('[name="advancePercent"]').value = "40";
  document.querySelector("#evaluate").scrollIntoView({ behavior: "smooth" });
  form.requestSubmit();
});

const sampleOpportunities = {
  cafe: { name: "Bloom Café — aprons", units: 120, price: 800, variableCost: 430, fixedCost: 5400, advancePercent: 50, paymentDays: 14, availableCash: 35000 },
  hotel: { name: "Northstar Hotel — napkins", units: 300, price: 260, variableCost: 150, fixedCost: 12000, advancePercent: 20, paymentDays: 45, availableCash: 25000 },
  studio: { name: "Studio 9 — tote bags", units: 80, price: 600, variableCost: 390, fixedCost: 1200, advancePercent: 50, paymentDays: 10, availableCash: 22000 },
};
const opportunityRows = [...document.querySelectorAll("[data-opportunity]")];
opportunityRows.sort((left, right) => {
  const leftAssessment = assessOpportunity(sampleOpportunities[left.dataset.opportunity]);
  const rightAssessment = assessOpportunity(sampleOpportunities[right.dataset.opportunity]);
  return Number(leftAssessment.risk !== "healthy") - Number(rightAssessment.risk !== "healthy")
    || leftAssessment.cashGap - rightAssessment.cashGap
    || rightAssessment.contribution - leftAssessment.contribution
    || sampleOpportunities[left.dataset.opportunity].paymentDays - sampleOpportunities[right.dataset.opportunity].paymentDays;
});
for (const row of opportunityRows) {
  const assessment = assessOpportunity(sampleOpportunities[row.dataset.opportunity]);
  row.querySelector(".opportunity-result strong").textContent = currency.format(assessment.contribution);
  const status = row.querySelector(".status");
  status.className = `status ${assessment.risk === "healthy" ? "status-green" : "status-amber"}`;
  status.textContent = assessment.risk === "healthy" ? "Healthy" : "Review";
  row.parentElement.append(row);
}
document.querySelectorAll("[data-opportunity]").forEach((row) => {
  row.addEventListener("click", () => {
    document.querySelectorAll("[data-opportunity]").forEach((item) => item.classList.remove("selected"));
    row.classList.add("selected");
    const sample = sampleOpportunities[row.dataset.opportunity];
    for (const [field, value] of Object.entries(sample)) form.elements[field].value = value;
    form.requestSubmit();
  });
});

document.querySelector("#add-payment").addEventListener("click", () => {
  const name = window.prompt("Customer or order name?");
  if (!name?.trim()) return;
  const amountText = window.prompt("Order amount in rupees?");
  if (amountText === null) return;
  const amount = Number(amountText);
  if (!Number.isFinite(amount) || amount <= 0) {
    window.alert("Enter an amount greater than zero.");
    return;
  }
  const row = document.createElement("tr");
  const orderNumber = `#${1049 + document.querySelectorAll("#payment-rows tr").length - 3}`;
  const orderCell = document.createElement("td");
  const number = document.createElement("strong");
  number.textContent = orderNumber;
  const customer = document.createElement("span");
  customer.textContent = name.trim();
  orderCell.append(number, customer);
  row.append(orderCell);
  for (const value of [currency.format(amount), "Not delivered", "Payment not recorded"]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }
  const status = document.createElement("td");
  status.innerHTML = '<span class="status status-amber">New record</span>';
  row.append(status);
  document.querySelector("#payment-rows").prepend(row);
});

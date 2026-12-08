# Financially informed opportunity selection

## Problem and hypotheses

A revenue-ranked order can exceed a microenterprise's available production cash or offer a smaller contribution than a lower-value order. The research asks whether cash-aware feasibility and recorded outcomes improve resource allocation. The first hypothesis is that accounting for working capital improves selection in cash-constrained fixtures. The second is that evidence-constrained model outputs reduce unsupported claims. The current sample is too small for population-level or causal conclusions.

## Experiment

The checked-in scenarios contain hand-established expected contribution, cash shortage and class labels. They cover the three bakery orders, requested and received advances, competing commitments, negative margin, zero revenue, missing data, insufficient stock and the cash boundary. Separate integration tests exercise delayed cash receipts, transaction replay, advances after cash posting and refunds.

The revenue baseline chooses the highest revenue and treats positive sales as feasible. Its numeric calculation metrics are unavailable. The single-model condition receives the scenario inputs and the deterministic financial tool observations. The rule condition directly executes the same PostgreSQL assessment used in the product. The validated model condition uses the same model, prompt, temperature and tool access as the single-model condition, validates the structured response and retains the financial engine's authoritative output. It is an evaluation of the numerical verification stage. The production companion also includes intent routing, guarded next actions and source navigation.

The script scores exact agreement for contribution, shortage amount and class. It records the best individual bakery order, top-choice correctness, forfeited contribution in paise, structured output validity, unsupported numeric or classification fields and elapsed time. Regret assumes an unfundable selection earns zero and the business can take only one order. Cost stays null when the provider supplies no billing figure. A shortfall score compares the actual amount, which is stricter than simply detecting a shortage. Invalid or unavailable model runs are identified. The provider may return different results or be unavailable on later runs.

Run npm run benchmark to regenerate results.json and RESULTS.md. Keep the fixture file unchanged when reproducing this run. The model alias may change upstream. Pin GEMINI_MODEL to an available version for a longitudinal experiment.

## Formula dictionary

| Quantity | Definition |
|---|---|
| Revenue | Quantity × unit selling price less the order-wide discount |
| Direct costs | Owner's estimate of materials, direct labour, fulfilment and other variable costs |
| Contribution | Revenue less direct costs |
| Contribution margin | 100 × contribution / revenue, unknown at zero revenue |
| Operating profit estimate | Contribution less known relevant operating expenses |
| Actual business cash | Opening cash plus payments, advances and other cash income, less refunds and paid expenses |
| Unrestricted cash | Actual cash less minimum reserve, other immediate commitments and remaining costs reserved for approved or open orders |
| Required upfront cash | Estimated upfront costs less already posted attributable expenses, floored at zero |
| Shortfall / additional advance needed | Positive difference between required upfront cash and unrestricted cash. A received advance already contributes to actual cash. |
| Expected economic value | Documented probability × conditional contribution less unconditional acquisition cost |
| Break-even units | Fixed costs divided by positive unit contribution, rounded upward to a whole unit |
| Projected cash | Opening actual balance plus cumulative projected flows through the date. Immediate commitments are scheduled today; expected receipts follow invoice due dates. |
| Recorded order contribution | Billed amount less recorded attributable direct expenses. Missing cost records leave it unknown. |

The individual ranking prioritizes current feasibility then estimated contribution. Group selection aggregates the shared upfront requirement and tracked stock demands. Forecasts assume payment on due dates and exclude already overdue receipts. Proposed advance percentages never become income automatically. These are operational measures for decisions, with no statutory tax or accounting certification.

## Originality and reuse

Rookies supplied a precedent for owner onboarding, order operations, communication and invoices. Its repository uses identity and persistence components that differ from this architecture. LeadPilot supplied the acquisition pipeline and structured-agent design precedent. The existing Raksharth prototype branch was inspected for ranking and funding assumptions. No source files were copied from those projects. This implementation adds posted-versus-proposed advances, exact paise evaluation, shared cash and inventory checks, approval reservations, immutable assessment history, transaction-safe posting and an independently runnable benchmark.

## Limitations

The fixtures are synthetic, include related variants of the same order and come from a single illustrative business domain. There is no longitudinal MSME outcome dataset, independently adjudicated user study, statistical power analysis or evidence of market-wide accuracy. No model can infer missing costs from these labels. Structured-field agreement does not establish a general hallucination rate. Latency includes network variability. A human owner remains responsible for approval.


# Raksharth

Raksharth is an INR-denominated financial decision workspace for Indian microenterprise owners. A bakery, retailer, freelancer or service provider uses one owner account to capture customer enquiries, assess working capital before accepting an order, record actual sales and costs, and compare outcomes with the original decision. English, Indian currency formatting and Asia/Kolkata are the current presentation defaults.

## Owner workflow

1. Register with Supabase Auth and verify the address, or use the configured Google sign-in flow. A new account is routed to six-step onboarding. Each saved step survives logout.
2. Enter opening cash, reserve and existing immediate commitments. Unknowns stay blank. Optionally add an initial priced catalogue item. An alternative on the first step explicitly creates the fictional bakery workspace.
3. Create customers, products and opportunities. Link one product and one customer per estimate. Enter quantity, price, discount, total and upfront direct costs. Proposed advances, received funds and optional documented conversion probabilities have different meanings.
4. Compare independent opportunities, or select a group to check shared cash and stock. Use the simulator to test a revised quote and an additional advance without posting a receipt. Save immutable assessments as the inputs change.
5. Approve a feasible opportunity. Approval reserves stock and unspent upfront costs. Converting an approved opportunity creates one order and decrements tracked stock. Reopening an approval releases the reservation and requires approval again.
6. Generate an invoice, record a partial payment, advance, refund or expense and mark the order fulfilled. Open the printable invoice or export a CSV. Recorded contribution uses billed sales and attributed costs, while cash uses actual movements.
7. Use the seven-day or custom forecast, profitability report, research benchmark or financial companion to inspect the outcome.

## Architecture and boundaries

Next.js App Router handles the public site, owner screens, forms, SSR sessions, reports and provider adapters. There is no separate Python service. The Supabase runtime client uses a public key with the current owner's session. The server-side model adapter supports Gemini and Ollama. Provider failures leave deterministic answers available. The developer-only fixture scripts access administrative credentials to provision isolated demonstration accounts.

The PostgreSQL functions in the migrations own the cash and feasibility rules. This lets a browser simulation and an approval transaction use the same calculation. TypeScript/JavaScript helpers handle display, projection, documented expected economic value and break-even quantity. The Supabase workspace response is an owner-scoped consistent snapshot. The current UI reads the full workspace, a practical limit for large ledgers.

## Working directory map

| Path | Responsibility |
|---|---|
| app/[...path]/page.tsx | Public and protected route dispatch, validated detail IDs, onboarding redirect |
| app/actions.ts | Auth, validated form dispatch, CSV parsing and simulations |
| components | Shell, forms, operations, finance, approvals, onboarding and reports |
| app/companion.ts, lib/provider.mjs, lib/recommendation.mjs | Bounded intent classification, read-only financial context, allowable actions, verification and durable activity |
| lib/types.ts, lib/forecast.ts, lib/analytics.mjs | Application record shapes, projections and supplementary financial calculations |
| supabase/migrations | Schema, RLS, transactional commands, formulas, provider quotas and combined funding check |
| tests | Embedded PostgreSQL tests, live browser acceptance and token recovery |
| research | Controlled fixtures, benchmark harness, observed results, methodology and limitations |
| scripts | Local environment setup and dedicated demo provisioning |

## Data and authorization

One auth user owns one business. Nine public tables store businesses, customers, products, opportunities, orders, invoices, financial transactions, history and request deduplication. Private receipt images live in the rk-receipts Storage bucket. Both the authenticated owner path and underlying transaction ownership are checked. A private provider-usage table rate-limits external requests. Composite foreign keys preserve owner identity across relationships. Public tenant tables have RLS. Browser roles have owner-filtered reads and no direct insert, update or delete grants. Mutation APIs derive the owner from the verified session, serialize mutations per owner and commit the business changes, immutable activity and idempotency record together. The API documentation describes individual commands.

## Agent responsibilities

The companion retrieves authenticated business context, classifies a question into one of four supported topics, fetches deterministic evidence and selects a supported next action. With consent, a provider may classify the question and choose among permitted recommendation codes. Structured validation rejects unfamiliar fields and actions. The renderer supplies every financial figure from the workspace. The companion cannot approve, post or communicate externally. Commercial approval is a separate, user-initiated transition. Proposal and message drafts remain editable by the owner before they are saved. Internal reminders run on demand with persisted per-check preferences. The communication simulator can turn incoming messages into incomplete opportunities without inventing prices. Email and calendar exports are local files.

## Research and continuation

The canonical example starts with ₹7,000 and zero reserve and commitments. Order B contributes ₹9,000 and is immediately feasible. Order A needs another ₹5,000. Orders B and C together need ₹3,000 more. An unconfirmed advance never increases cash. The regression suite includes both shared cash and stock. See IMPLEMENTATION_STATUS.md for verification results and outstanding work, research/METHODOLOGY.md for the scope of the experiment, and docs/ARCHITECTURE.md for the data flow.

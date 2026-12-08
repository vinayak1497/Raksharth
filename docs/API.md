# Application interfaces

Use Supabase Auth cookies for the Next.js app or an authenticated Supabase user session for RPC calls. All monetary form inputs use rupees with up to two decimal places. Response amounts use integer paise. Never pass a tenant identity as a substitute for the authenticated user.

| Interface | Purpose |
|---|---|
| rk_workspace() | Business, balances, customers, products, opportunities with current assessments, orders, invoices, ledger and activity |
| rk_save(action, payload, token) | Preferred command entry. Applies basic mutations, commercial terms, transaction dates and the optional onboarding product |
| rk_command(action, payload, token) | Base transactional command engine |
| rk_simulate(price_rupees, quantity, cost_rupees, upfront_rupees, advance_rupees, opportunity_id) | Hypothetical terms under current cash and stock constraints |
| rk_combined(opportunities) | Shared cash and capacity test for one to fifty open opportunity UUIDs |
| rk_import(action, records, token) | All-or-nothing batch of one to fifty opportunities or ledger entries |
| rk_allow_provider(service) | Reserves one of twenty per-owner hourly requests for Places or the companion |
| rk_convert_enquiry(message_id, title, quantity, token) | Creates one unpriced opportunity from an owner-recorded incoming message and retains its requirements |
| rk_receipt_ids() | Lists the current owner’s transactions with private storage attachments |
| GET /api/export?kind=KIND&from=YYYY-MM-DD&to=YYYY-MM-DD | Date-filtered CSV for transactions, opportunities, sales, orders, invoices, inventory, recommendations or forecast |
| GET /api/receipts/[id] | Authenticated binary attachment download for one ledger record |
| GET /api/drafts/[id] | Downloads an internal proposal as an email draft or a scheduled meeting as a calendar file |
| GET /invoice/[id] | Owner-only printable invoice |
| GET /auth/callback | Supabase PKCE code exchange and allowlisted destination |
| POST /auth/verify/confirm | Same-origin, single-use token verification |

## Core command payloads

| Action | Required fields and behaviour |
|---|---|
| profile, onboard | name plus optional profile object, opening, reserve, commitments. Unspecified financial values stay unknown. onboard marks setup complete. |
| demo | Empty object. Seeds a new workspace only. |
| customer | name, optional contact |
| product | name, price, optional cost and tracked stock |
| stock | product UUID and signed quantity change |
| opportunity, revise | name, qty, optional price, optional customer, product, discount, cost, upfront, due, acquisition, probability, promised_advance, payment_terms, delivery_date. revise also takes opportunity UUID. |
| evaluate, approve, convert, fulfil | opportunity UUID. Approval checks finance and capacity. Conversion rechecks and requires prior approval. |
| stage | opportunity and one of Enquiry, Qualified, Proposal, Archived |
| invoice | opportunity and optional due date |
| transaction | kind, amount, optional category, method, occurred_on and opportunity. Payment requires an invoice. Advance and Refund require a linked opportunity. |
| proposal, followup, message | text and associated opportunity where applicable. Follow-ups accept a date. Saved internally. |
| assistant, automation | Workspace-local activity with mode and text |

For each logical mutation use one UUID token and retry the same payload with the same token. Conflicting reuse fails. An owner lock serializes competing financial decisions. Failures roll back the whole command. Business errors use PostgreSQL P0001. A foreign key or uniqueness error rejects an invalid link or duplicate invoice. Direct client updates to the tables are denied.

## Example

```ts
const { data: id, error } = await supabase.rpc("rk_save", {
  action: "opportunity",
  payload: { name: "Gift boxes", qty: 1, price: "15000", cost: "6000", upfront: "6000" },
  token: crypto.randomUUID()
})
```

Keep the token across retries. The returned UUID identifies the saved opportunity. Re-read rk_workspace to see its assessment and audit entry.

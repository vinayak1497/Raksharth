# Raksharth project memory

Last updated 8 December 2026. The implementation is in the local checkout on `main`, tracking `origin/main`. The application changes and this handoff are local. Hosted Supabase migrations have already been applied.

## What we are building

Raksharth helps an Indian microenterprise owner answer two questions before accepting work. How much will this order contribute after direct costs? Can the business fund it while covering its other commitments? The owner can compare enquiries, negotiate terms, approve an order, invoice it, record receipts and expenses, and revisit the original estimate alongside the actual outcome.

The research objective for Aavishkar 2026–27 is to evaluate whether financially informed opportunity selection improves on ranking by sales value. INR is the default currency and Asia/Kolkata is the business timezone. The owner makes consequential decisions.

## Work completed through 7 December 2026

| Workstream | Tasks completed and decisions retained |
|---|---|
| Repository and setup | Inspected the workspace, connected the supplied GitHub repository, reviewed the separate Raksharth prototype branch and examined the Rookies and LeadPilot precedents. Preserved the prototype branch. Initialized Next.js App Router with React and strict TypeScript. Created an allowlisted local environment setup and excluded secrets and fixture logins from Git. |
| Database and authorization | Confirmed the target Supabase project had zero public tables and zero users before implementation. Applied eight migrations covering the workspace schema, commands, assessment snapshots, commercial terms, provider limits, combined selection, incoming enquiries and private receipt storage. Added row-level security, tenant-scoped relationships, per-owner mutation locking and request deduplication. |
| Identity and workspace | Built the public site, privacy and terms pages, registration, verification, login, recovery, logout and session refresh. Added protected routes, six resumable onboarding steps, an optional first product, the dashboard, mobile navigation, global search and account settings. Created a separate fictional bakery workspace for demonstrations. |
| Opportunity decisions | Implemented manual entry, CSV import, pipeline stages, estimate revision, missing-data handling and immutable assessment history. Added contribution, margin, unrestricted cash, shortfall, required advance and documented expected-value calculations. Added scenario simulation and a group check for orders competing for cash or stock. |
| Approval and fulfilment | Built customer profiles, product and service catalogues, stock adjustments, opportunity approval and order conversion. Approval reserves resources. Conversion rechecks feasibility and consumes tracked stock. Orders retain their customer, estimate, decision history, invoice and payments. |
| Finance and reporting | Added numbered printable invoices, partial payments, advances, refunds, expenses and private receipt images. Built cash-flow projections, order/product/customer contribution analysis, break-even calculations and eight CSV reports. Confirmed a retry cannot post a second payment and a failed CSV batch rolls back. |
| Communications and intelligence | Built the communication simulator, linked enquiry drafts, proposals, follow-ups, meeting scheduling, email and calendar file exports, and owner-run reminders. Added a configurable Places search adapter and a financial companion with Gemini, Ollama and deterministic processing paths. Model output is validated, and displayed financial figures come from workspace records. |
| Research and handoff | Wrote the scenario dataset, benchmark harness, formula dictionary, methodology, limitations, reuse register, architecture diagrams, API reference and setup instructions. Recorded actual benchmark runs and provider failures. Added this dated project memory. |

## Bakery acceptance case

The fictional bakery starts with ₹7,000 cash, zero minimum reserve and zero immediate commitments. These three independent estimates are a quick regression check after changing the financial engine.

| Order | Sales value | Upfront direct costs | Contribution | Cash shortfall |
|---|---:|---:|---:|---:|
| A | ₹20,000 | ₹12,000 | ₹8,000 | ₹5,000 |
| B | ₹15,000 | ₹6,000 | ₹9,000 | ₹0 |
| C | ₹10,000 | ₹4,000 | ₹6,000 | ₹0 |

B ranks first. B and C together require ₹10,000 upfront, leaving a ₹3,000 gap. Simulating a ₹6,000 advance makes A feasible under the stated assumptions. Only recording a received advance changes actual cash. For B, issuing a ₹15,000 invoice, collecting ₹5,000 and paying ₹6,000 in costs leaves ₹6,000 cash, ₹10,000 receivable and ₹9,000 recorded contribution.

## Verification record

- Type checking, lint and the production build passed. The automated finance and database suite reported **30 passing tests**. Desktop and 390-pixel mobile layouts were inspected, and the clipped mobile search control was corrected.
- Hosted browser tests exercised onboarding, the three-opportunity bakery workflow, approval, order conversion, payment, expenses, re-login and persisted history. A second owner was denied access through detail URLs, direct table reads, RPC arguments and private receipt downloads.
- Browser checks covered all eight CSV exports, simulated enquiry conversion, receipt upload and byte-identical download, calendar timezone conversion, unsent email export and the evidence-linked companion. A synthetic owner question completed using cloud Gemini.
- Hosted signup confirmation and password recovery passed using single-use tokens. Public signup reached Supabase, which rejected reserved test addresses or rate-limited outbound email. The business acceptance suite used confirmed QA accounts. Delivery to a real mailbox remains unverified.
- The benchmark compared four conditions on 12 synthetic fixtures. Revenue-only ranking matched 5 classifications and chose A. The rules, single-model and validated-model conditions each matched 12 and chose B. Both model conditions received deterministic tool observations. These results do not establish an advantage for a multi-agent system on real businesses. [Measured results](research/RESULTS.md)

## Open work and integration boundaries

- WhatsApp supports simulation and has a WAHA intake integration prepared for deployment. Live messaging, mailbox and calendar synchronization, payment verification and background scheduling remain open. Payments are owner-recorded. Interactive Google consent, live Places search and the local Ollama adapter still need end-to-end verification.
- Estimates currently cover one product or service line and reserve finished units. Multi-line orders, ingredient recipes, independently dated supplier payables, tax lines and multi-period production or hiring scenarios remain open.
- Larger ledgers need pagination. Localization, a broader accessibility audit and independently adjudicated research datasets remain open. Synthetic QA accounts remain in the development project, separate from the bakery demo.

## Resuming work

Use [README.md](README.md) for startup and demo commands, [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for the code map and [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for detailed verification and known limits. Review the local [Next.js instructions](AGENTS.md) before editing code. Check Git status before switching branches because the implementation is in the working tree.

After each substantial task, append a dated entry below with the change, the files or migration involved, the verification actually run and anything still open. Keep credential values and private login details out of this file.

### 7 December 2026 — Memory handoff

Created the initial project history from the implementation record, repository contents and stored benchmark results. Verification results above are from the implementation sessions.

### 8 December 2026 — WhatsApp intake

Added the WAHA HTTP receiver and owner-scoped, duplicate-resistant message storage. Applied migration `20261208000100_waha_ingress.sql` to the linked development database. The suite passed 31 tests and TypeScript passed. Imported the four-node draft into the user's n8n editor. Live delivery still requires the Azure host, reachable application endpoint, credentials, publication and phone pairing. See [setup guide](integrations/waha/SETUP.md).

### 8 December 2026 — Visual redesign

Inspected the rendered Jupiter Engineering site and its published [stylesheet](https://jupiterengg.co.in/assets/index-BM7WWro3.css). Used its ivory surface (#F5F5F0), near-black typography, orange accent (#FF6A2B), Switzer family and editorial serif treatments. The implementation uses original Raksharth layouts, local fonts and business photographs. Shared styling lives in `app/style.css`. The thirteen-section landing page uses `app/page.tsx`, `components/landing.tsx` and `app/landing.css`.

The public simulator assumes direct costs are paid upfront and calculates in integer paise. Its inputs stay in the browser. Verified a ₹5,000 hypothetical advance closes the default funding gap. Lint, type checking and production build passed. Chrome checks covered the landing controls, five viewport widths (320–1440 px), registration, login, legal pages and all eighteen navigation destinations in the signed-in demo. Onboarding for a new owner and private record detail pages were outside this visual pass. The redesign is local.

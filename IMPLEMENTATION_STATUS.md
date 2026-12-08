# Implementation status

Verified on 7 December 2026. The local production application is available at http://localhost:3000. The working copy tracks the supplied repository's main branch. Implementation changes are local.

## Working product

| Area | Implemented and verified scope |
|---|---|
| Public site and identity | Product site, login, registration, verification, password recovery, reset, sign-out, session refresh, privacy and terms. Google login is conditional on the Supabase provider settings. |
| Onboarding and demo | Six resumable steps, unknown financial values, optional initial product, explicit fictional demo seed and separate provisioned demo login. |
| Workspace | All requested primary route families, mobile navigation, global search, contextual creation, account menu, activity history and owner-only detail routes. |
| Opportunities and pipeline | Manual entry, atomic CSV import, linked simulated enquiries, edit/reassess, feasibility and contribution ranking, optional economic-value ranking, proposed payment terms, combined cash/stock comparison, proposal drafts, follow-ups and meeting files. |
| Financial decisions | Integer-paise calculations, immutable decision snapshots, competing cash and stock reservations, approval, reassessment on conversion, hypothetical advance simulation and missing-data classification. |
| Operations | Customers and customer financial history, priced products or services, tracked or untracked stock, adjustments, orders, fulfilment, uniquely numbered invoices and printable PDF through the browser. |
| Finance | Dated cash ledger, advances, partial payments, refunds, attributable and general expenses, unrestricted cash, invoice balances, cash-flow projection, realized versus estimated contribution, product/customer aggregation and break-even calculator. |
| Storage and reports | Private PNG/JPEG receipt attachments with storage RLS; eight date-selectable or current-snapshot CSV reports; printable owner reports and invoices. |
| Intelligence | Gemini and deterministic companion paths verified. Intent classification and next-action selection are bounded by a read-only context and validated action codes. Human approval controls order commitment. |
| Communications and rules | Local WhatsApp-style simulator, one-time enquiry-to-opportunity conversion, proposals downloadable as unsent email, meetings downloadable as calendar files, configurable internal reminder checks and manual execution history. |
| Research | Scenario dataset, independent expected outputs, four baseline/framework conditions, measured JSON results, summary, formula dictionary, limitations, architecture diagrams and reuse register. |

## Database and credentials

Eight migrations match the linked Supabase migration history. The target had zero public tables and zero auth users before implementation. The application uses a public key and the authenticated owner session. Owner-scoped functions, composite foreign keys and RLS protect the records. Database commands serialize competing mutations and deduplicate retried requests. Real cross-owner checks covered table reads, RPC arguments, detail URLs and receipt downloads. Existing credential files were preserved. A source scan found zero supplied credential values in the Git-visible files.

## Verification results

| Check | Observed result |
|---|---|
| Dependency installation | Completed; npm reported zero known dependency vulnerabilities at verification time. |
| TypeScript, ESLint, production build | All passed. Production server responded HTTP 200. |
| Automated finance and database suite | 30 passing tests, including nested cases. No failures. Embedded PostgreSQL exercised the checked-in migrations with an isolated Auth/Storage catalogue fixture. |
| Hosted business acceptance | Passed onboarding, creation of a customer and product, three manually entered bakery opportunities, ranking, hypothetical advance, approval, order, invoice, partial payment, expense, fulfilment, updated metrics, history and re-login. |
| Authentication | Anonymous protection, login and logout passed. Real signup confirmation tokens, recovery tokens, password change and single-use replay rejection passed in a separate hosted browser test. |
| Registration delivery limitation | The public form reached Supabase. Supabase rejected the fixture's reserved-domain address or returned its outbound email rate limit. The business acceptance test used confirmed isolated fixtures. Actual end-user mailbox delivery remains unverified. |
| Extended browser checks | Private receipt upload and byte-identical download, cross-owner denial, simulated enquiry conversion, all eight CSV downloads, report display and source-linked companion passed. Calendar timezone conversion and unsent email export were checked on the production server. |
| Responsive UI | Desktop and 390-pixel mobile layouts inspected. Mobile navigation and viewport checks passed. Browser acceptance reported no uncaught application errors. |
| AI | A synthetic owner question completed using cloud Gemini. The deterministic path and model-response guards were tested. The Ollama adapter is implemented; a local model was not exercised. |
| Benchmark | All four conditions ran. Across 12 fixtures the revenue baseline matched 5 classifications. The rule engine, single-model condition and validated condition each matched 12. The AI conditions had access to the deterministic tool observations. Transient provider failures are recorded in the machine-readable results. |

## Known limits and outstanding work

- **Messaging and payments.** WhatsApp credentials were blank. Live delivery, Gmail mailbox synchronization, Google Calendar synchronization, payment-provider verification and externally hosted payment links are outstanding. The delivered adapters support simulated enquiries, local draft exchange and manual payment recording.
- **Provider configuration.** Google OAuth is exposed according to the connected project's provider setting. Interactive Google consent and user-authorized live Places search were not exercised. No paid service was enabled. Actual email delivery needs a deliverable mailbox, valid SMTP configuration and available quota.
- **Planning and accounting.** Each estimate covers one product or service line. Stock reservations cover finished units. Ingredient recipes, multi-line orders, supplier payables with independent due dates, multiple inventory locations, tax-line accounting and multi-period production schedules remain outstanding. The simulator covers unit price, quantity, cost and advance changes. Hiring and recurring-expense scenarios need additional dated assumptions.
- **Automation.** Owner-run reminders, saved decisions and constrained AI recommendations are operational. Background scheduling and externally executed approval workflows require a scheduler and authorized providers. The hosted integration uses a compact TypeScript workflow with PostgreSQL functions.
- **Scale and research.** The UI reads an owner workspace snapshot. Large-ledger pagination, extended accessibility auditing, multilingual UI and larger independently adjudicated research datasets remain future work. The small controlled comparison establishes fixture agreement and carries no claim of improved real-business outcomes.
- **Development accounts.** Isolated synthetic acceptance accounts and their records remain in the connected development project. The dedicated bakery demo account is separate. Its login is available only in the ignored local demo login file.

See README.md for startup, demo, migrations and test commands. PROJECT_CONTEXT.md describes the implementation handoff.


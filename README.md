# Raksharth

A finance-first workspace for Indian microenterprise owners. Compare orders against working capital, approve affordable work, issue invoices and measure the actual outcome. All product routes run inside one Next.js application backed by Supabase Auth, PostgreSQL and private Storage.

## Run on this computer

The supplied project is linked and migrated. Open PowerShell in this directory. The verified environment uses Node 22.18, npm 10.9 and Supabase CLI 2.120.

```powershell
npm.cmd install
npm.cmd run dev
```

Open [the local application](http://localhost:3000). If the production server from the implementation session is still running on that port, use it directly. To run development alongside it, use `npm.cmd run dev -- --port 3100`. Authentication redirect URLs must match the origin used for the browser flow.

### Open the fictional bakery

A dedicated account has been provisioned for the canonical demonstration. Its local login is in `.local/demo-login.json`. Open the login page and enter the credentials from that file. It is excluded from Git. To provision the demo on another development project, or verify the current one, run:

```powershell
npm.cmd run demo
```

This optional local script reads the supplied admin credential to create a confirmed synthetic account. It then signs in as that owner and seeds through the ordinary authenticated database functions. Re-running it preserves existing demo activity. A newly registered owner can also choose **Load fictional bakery** on the first onboarding screen. Completing normal onboarding creates an empty business.

### Try the core workflow

1. In Opportunities, compare the three bakery orders. B has ₹9,000 contribution. A has a ₹5,000 cash gap.
2. Select B and C under **Check orders together**. They share ₹7,000 and have a combined ₹3,000 shortfall.
3. Open A, expand **Simulate revised terms**, and enter ₹6,000 as an additional advance. Inspect the hypothetical result. The current ledger stays at its existing balance.
4. Open B, approve it and convert it into an order. Generate the invoice. Record a ₹5,000 payment and a ₹6,000 ingredient expense against B.
5. Open Finance. Cash is ₹6,000, billed sales are ₹15,000, receivables are ₹10,000 and recorded order contribution is ₹9,000. These figures assume the initial demo state and no other entries.
6. Review the original decision, dated transactions and printable invoice. Use Reports to export records.

## Configure a fresh checkout

Copy `.env.example` to `.env.local` and fill in the Supabase project URL, public key and local app origin. When the supplied `Secret/.env` is available, this one-time command creates the runtime file from an allowlist instead:

```powershell
npm.cmd run env:local
```

It refuses to overwrite an existing runtime file. The application does not require a service-role key. Keep administrative credentials in the ignored source file for fixture provisioning only.

After authenticating the Supabase CLI, inspect the intended development project, link it and review the migration dry run before applying:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db query --linked "select count(*) from pg_tables where schemaname='public'"
supabase db push --dry-run
supabase db push --yes
supabase migration list --linked
```

The migrations create the owner-scoped schema, command and calculation functions, and a private receipt bucket. A new project needs Supabase Auth and Storage. The supplied project was empty before these migrations.

### Authentication

Enable email/password in Supabase Auth. Set the Site URL to your local origin and allow its `/auth/callback` URL, including the recovery flow. Google login appears when Supabase reports the Google provider enabled. Configure the Google client in Supabase's provider settings. Interactive Google consent requires a real Google account.

For token-hash confirmation templates, set the confirmation link to `{{ .SiteURL }}/auth/verify#token_hash={{ .TokenHash }}&type=signup` and the recovery link to `{{ .SiteURL }}/auth/verify#token_hash={{ .TokenHash }}&type=recovery`. The token is submitted on explicit confirmation. The app also supports the standard PKCE callback. Actual email delivery requires a deliverable address, working SMTP configuration and provider quota.

### AI and integrations

- Set `AI_PROVIDER=gemini`, `GEMINI_API_KEY` and optionally `GEMINI_MODEL` for cloud classification and bounded recommendations. The default model alias is `gemini-flash-lite-latest`.
- For local inference set `AI_PROVIDER=ollama`, `OLLAMA_URL` and an installed `OLLAMA_MODEL`. The deterministic companion works without either provider.
- `GOOGLE_MAPS_API_KEY` enables owner-initiated Google Places Text Search on an already authorized project. Provider failure leaves manual capture and CSV import available.
- WhatsApp inbound enquiries run through the Azure WAHA gateway and n8n; see [WhatsApp Azure deployment](docs/whatsapp-azure-deployment.md). A saved incoming enquiry can create one linked unpriced opportunity. Record requirements and estimates before approval. Payments are manually recorded. Download proposal drafts as email files and scheduled meetings as calendar files. External delivery requires an owner action outside this app.

## Verification commands

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run benchmark
npm.cmd run build
npm.cmd start
```

The production server listens on [localhost:3000](http://localhost:3000). The application backend runs in the same process. PostgreSQL functions execute in the connected Supabase project.

With the application running and desktop Chrome installed, execute the hosted development-project checks in this order:

```powershell
npm.cmd run test:e2e
npm.cmd run test:auth
npm.cmd run test:extensions
```

The browser suites provision synthetic users or add records to the isolated QA workspace. They read the development project's fixture credential from `Secret/.env`. The extension suite uses the two fixture logins saved by the main acceptance suite. The main test records a public signup delivery block separately and uses a confirmed fixture to test subsequent business steps. The auth suite uses real hosted single-use tokens without depending on a mailbox. `TEST_APP_URL` selects another local server. Embedded PostgreSQL tests require neither cloud credentials nor Docker.

The benchmark writes machine-readable results and a summary. `npm.cmd run benchmark -- --retry-pending` retries unavailable arms on the same model and fixtures while retaining prior provider failure evidence.

## Project references

- [Implementation status](IMPLEMENTATION_STATUS.md)
- [Product and development context](PROJECT_CONTEXT.md)
- [Architecture diagrams](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [WhatsApp gateway on Azure](docs/whatsapp-azure-deployment.md)
- [Research methodology and formulas](research/METHODOLOGY.md)
- [Measured benchmark results](research/RESULTS.md)

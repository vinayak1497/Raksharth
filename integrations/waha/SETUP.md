# Azure WAHA and n8n setup

> **Current production topology:** the live deployment uses the existing Azure
> VM `waha-server` with WAHA bound to `127.0.0.1:3000`, private connectivity to
> the AWS n8n host over Tailscale, and no public WAHA port or Caddy. See
> [docs/whatsapp-azure-deployment.md](../../docs/whatsapp-azure-deployment.md)
> for the verified configuration. The Caddy/public-HTTPS steps below are kept
> as the original bootstrap reference and are not how production runs.

This project contains an inbound WhatsApp enquiry bot. WAHA receives a text message, sends its `message` event to n8n, n8n calls Raksharth, and Raksharth stores the enquiry once. Acknowledgements are sent only for a newly recorded direct text message. The owner can then open Communication and create an unpriced opportunity from the enquiry.

## 1. Prepare Azure

In the Azure portal create a budget alert below the available credit, then create one Ubuntu Linux VM with an SSH key. Start with a small general-purpose size available in your region and inspect the estimated monthly price in the portal before creating it. Select a public IP. In the network security group allow SSH (22) from your own IP and HTTP/HTTPS (80/443). Keep WAHA's application port 3000 closed publicly. Give the VM a DNS name such as `waha.yourdomain.example` pointing at its public IP.

Connect over SSH. Install Docker Engine and the Compose plugin using the official Docker Ubuntu instructions. Confirm `docker compose version`. Copy this `integrations/waha` directory to the VM, then replace `waha.example.com` in `Caddyfile` with the real WAHA hostname. Copy `.env.example` to `.env`. Generate independent long random values for `WAHA_API_KEY` and `WAHA_DASHBOARD_PASSWORD`. Do not commit the resulting file.

Run `docker compose up -d` in the copied directory. Caddy obtains HTTPS for the DNS name. Open `https://YOUR-WAHA-HOST/dashboard`, sign in with the dashboard credentials and connect with the API key. Create/start the `default` session. On your phone open WhatsApp, then **Linked devices → Link a device** and scan the WAHA session QR. Confirm the session is working before sending any test message. The named Docker volume retains the session across container restarts.

WAHA is an unofficial WhatsApp client. Linking a primary personal number carries account restriction risk. Start with one-to-one messages you control. Keep the API key and dashboard password private. Avoid bulk or unsolicited messages. If the phone session disconnects, inspect the dashboard and pair again.

## 2. Make Raksharth reachable to n8n

Your hosted n8n at `https://rookiesn8n.me` needs an HTTPS URL for the Raksharth application. A local `localhost:3000` process cannot receive its HTTP requests. Deploy the existing Next.js application to an HTTPS host or expose a temporary secure development tunnel. Configure these server-only variables there:

- `WAHA_OWNER_ID` is the UUID of the Raksharth business owner whose enquiries should be saved. Read it from that owner's Supabase Auth user record. Use a real owner workspace, not the fictional bakery demo.
- `WAHA_INGRESS_SECRET` is a new long random value used only between n8n and Raksharth.
- `SUPABASE_SECRET_KEY` is the supplied server-side Supabase key. This is used only by the protected machine ingress endpoint, with a fixed owner ID. Keep it on the application server.
- `WAHA_SESSION=default` matches the WAHA session name.
- Keep the existing `NEXT_PUBLIC_SUPABASE_URL` and publishable key.

Apply `20261208000100_waha_ingress.sql` to the linked Supabase project using `supabase db push --dry-run` followed by `supabase db push`. Verify the application responds at `https://YOUR-RAKSHARTH-HOST`.

## 3. Import the n8n workflow

Sign in to the empty workflow you linked. In its top menu choose **Import from File** and select `n8n-workflow.json`. The Raksharth URL is already `https://raksharth.vercel.app/api/integrations/waha`; replace `AZURE_WAHA_TAILSCALE_IP` in the acknowledgement node with the Azure VM's Tailscale IPv4 address. In **WAHA message**, select an n8n Header Auth credential whose header is `X-Waha-Source` and whose value is the third secret in WAHA's `WHATSAPP_HOOK_CUSTOM_HEADERS`. In the **Record in Raksharth** HTTP Request node select another Header Auth credential whose header name is `x-raksharth-key` and whose value is `WAHA_INGRESS_SECRET`. In **Send acknowledgement**, select a third Header Auth credential with header `X-Api-Key` and the WAHA API key. Save and publish the workflow. Use the production webhook URL `https://rookiesn8n.me/webhook/raksharth-waha`.

Configure exactly one webhook mechanism. Production uses the session-level webhook (`PUT /api/sessions/default`) with URL `https://rookiesn8n.me/webhook/raksharth-waha`, event `message`, and the `X-Waha-Source` header. Do not also set `WHATSAPP_HOOK_URL` for the same event. The session status must remain `WORKING`.

## 4. Test the full path

Send a short text from a separate phone you control to the linked WhatsApp number. The workflow should show one execution. In Raksharth, open Communication and confirm the text appears as an incoming enquiry. The sender should receive the fixed acknowledgement once. Replaying the same WAHA message ID through n8n must not create a duplicate enquiry or second acknowledgement. Open the message in Raksharth, choose **Prepare opportunity draft**, then enter price, costs and customer details before requesting approval.

The bot ignores self-sent messages, groups, media and empty text. It accepts direct WhatsApp IDs ending in either `@c.us` or `@lid`, and replies to the exact received identifier. `@lid` identifiers are not phone numbers and must never be truncated. A failed n8n execution should be inspected and retried using the same WAHA message ID.

## 5. Azure operating checks

Inspect `docker compose ps`, WAHA session status and n8n executions after a VM restart. Keep the Azure budget alert active and check daily accrued cost in Cost Management. A running VM, public IP and disk can consume the credit even when the bot is idle. Update the WAHA image deliberately and keep a backup of the Docker session volume. Avoid pasting the WhatsApp API key, n8n credentials or Supabase server key into workflow notes or Git.

Sources include the official [Azure Linux VM guide](https://learn.microsoft.com/en-us/azure/virtual-machines/linux/quick-create-portal), [Azure cost guidance](https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/avoid-charges-free-account), [Docker Ubuntu installation](https://docs.docker.com/engine/install/ubuntu/), [WAHA quick start](https://waha.devlike.pro/docs/overview/quick-start/), [WAHA receiving guide](https://waha.devlike.pro/docs/how-to/receive-messages/) and [WAHA security guide](https://waha.devlike.pro/docs/how-to/security/).

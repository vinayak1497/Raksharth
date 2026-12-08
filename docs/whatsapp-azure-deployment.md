# WhatsApp gateway on Azure WAHA

This document describes the production WhatsApp path for Raksharth: the
existing Microsoft Azure VM running WAHA, the AWS EC2 n8n instance, and the
Vercel application. It replaces the earlier Render-hosted WAHA prototype.

Only one WAHA instance is authoritative: the Azure VM `waha-server`. Do not
create another WAHA deployment.

## Architecture

```text
Customer WhatsApp
      |
      v
Raksharth WhatsApp number (linked device, session "default")
      |
      v
WAHA GOWS on Azure VM waha-server (127.0.0.1:3000)
      |
      |  webhook: message + X-Waha-Source header
      v
n8n on AWS EC2 (https://rookiesn8n.me/webhook/raksharth-waha)
      |
      |  HTTPS + x-raksharth-key
      v
Raksharth Next.js API on Vercel
(https://raksharth.vercel.app/api/integrations/waha)
      |
      +--> Supabase (database, auth, storage)
      +--> Gemini / deterministic companion
      |
      v
n8n receives { accepted, reply }
      |
      |  private Tailscale network + X-Api-Key
      v
Azure WAHA /api/sendText
      |
      v
Customer receives the reply
```

Boundaries:

- Vercel never calls WAHA directly. Its serverless functions are not on the
  Tailscale network and must not receive a private WAHA address.
- n8n is the only WAHA client. It owns the outbound `sendText` call.
- WAHA is bound to `127.0.0.1:3000` on the VM. It is never exposed on the
  public internet. Administrative access is through SSH port forwarding or the
  private Tailscale network.
- The WhatsApp session is `default` and is authenticated once through WhatsApp
  Linked Devices. Restarts reuse the persisted session volume and do not need a
  new QR scan while the link is valid.

## Azure virtual machine

| Item | Value |
|---|---|
| Resource group | `whatsapp-mvp-rg` |
| VM name | `waha-server` |
| Region | India South Central (`indiasouthcentral`) |
| Size | `Standard_B2als_v2` (2 vCPU, 4 GiB) |
| OS | Ubuntu Server 24.04 LTS, x86-64 |
| OS disk | 30 GB StandardSSD_LRS |
| Public IPv4 | `172.198.58.249` (administrative SSH only) |
| Admin user | `azureuser` |
| SSH key | `Secret/waha-server_key.pem` (never committed) |

SSH access:

```bash
ssh -i "C:/Users/Vinayak Umesh Kundar/Desktop/Raksharth/Secret/waha-server_key.pem" \
  azureuser@172.198.58.249
```

The private key must stay outside Git. `.gitignore` covers `Secret/`, `*.pem`
and `.env*`.

## WAHA installation

Directory: `/home/azureuser/whatsapp-waha`

Files:

- `.env` (mode `600`, contains credentials; never commit)
- `docker-compose.yml`

Running state (verified):

- Image: `devlikeapro/waha:gows`
- Container: `waha`, restart policy `unless-stopped`
- Engine: `GOWS`
- Version: WAHA `2026.11.1` CORE
- Listener: `127.0.0.1:3000` only
- Session: `default`, status `WORKING`
- Volumes: `whatsapp-waha_waha_sessions` → `/app/.sessions`,
  `whatsapp-waha_waha_media` → `/app/.media`

Compose environment (current, valid for this version):

```yaml
environment:
  WHATSAPP_DEFAULT_ENGINE: GOWS
  WAHA_WORKER_RESTART_SESSIONS: "True"   # valid; defaults to True
  WAHA_PRINT_QR: "False"
  TZ: Asia/Kolkata
```

`WHATSAPP_RESTART_ALL_SESSIONS=True` is the documented alternative for
starting stopped sessions after a container restart. Do not use
`docker compose down -v`, `docker volume prune`, or any command that removes
`whatsapp-waha_waha_sessions`: it contains the authenticated WhatsApp device.

Public port 3000 is closed. Only SSH (22) is reachable from outside, and the
Azure NSG should keep it restricted to trusted addresses.

## API authentication

WAHA requires `X-Api-Key` on every API call. The plain key is stored as
`WAHA_API_KEY` in the VM `.env`; the container entrypoint stores only its
sha512 hash at runtime, which is why `docker exec waha printenv WAHA_API_KEY`
shows a hash. Send the plain key from `.env`.

Verified checks on the VM:

```bash
cd ~/whatsapp-waha
KEY=$(grep '^WAHA_API_KEY=' .env | head -1 | cut -d= -f2- | sed 's/["]//g' | tr -d '\r' | xargs)
curl -s -o /dev/null -w '%{http_code}\n' -H "X-Api-Key: $KEY" \
  http://127.0.0.1:3000/api/sessions
```

Expected `200`. A `401` almost always means the key was copied with quotes,
trailing whitespace/CR, or the client used the hashed container value instead
of the plain `.env` value. The outbound `POST /api/sendText` to the account's
own number returned `201` in the current deployment.

Do not print the key, the dashboard password, or the source secret in logs,
screenshots, tickets, or commits.

## Dashboard access

The dashboard is not public. Use an SSH tunnel from the laptop:

```bash
ssh -i "C:/Users/Vinayak Umesh Kundar/Desktop/Raksharth/Secret/waha-server_key.pem" \
  -L 3001:127.0.0.1:3000 -o ExitOnForwardFailure=yes azureuser@172.198.58.249
```

Open <http://localhost:3001/dashboard/>. Worker name `Raksharth WAHA`, API URL
`http://localhost:3001`. The tunnel is for administration only; production
message flow does not depend on it.

## Webhook configuration

The `default` session is configured to deliver only `message` events to n8n,
with a source header:

```json
{
  "name": "default",
  "config": {
    "webhooks": [
      {
        "url": "https://rookiesn8n.me/webhook/raksharth-waha",
        "events": ["message"],
        "customHeaders": [
          { "name": "X-Waha-Source", "value": "<WAHA_SOURCE_SECRET>" }
        ]
      }
    ]
  }
}
```

Applied with `PUT /api/sessions/default`. The value of `WAHA_SOURCE_SECRET` is
generated on the VM and stored in `/home/azureuser/whatsapp-waha/.env`. It is
shared with the n8n "WAHA message" webhook credential. Changing the session
config restarts the session from the persisted volume; it returned `WORKING`
without a QR scan after the update.

Only this session webhook is configured. Do not also set
`WHATSAPP_HOOK_URL` for the same event, or n8n will receive every message
twice.

## Tailscale private connectivity

Tailscale is installed and authenticated on the Azure VM (`tailscale 1.106.4`,
tailnet `tail3d94bc.ts.net`). The VM has private address `100.109.179.86` and
MagicDNS name `waha-server.tail3d94bc.ts.net`. The private TCP proxy is active
and restricted to the tailnet:

```bash
sudo tailscale serve --bg --tcp=3000 tcp://127.0.0.1:3000
tailscale serve status
```

Verified from the Azure VM over the private address: `GET /api/sessions` with
`X-Api-Key` returned `200` on both the IP and the MagicDNS name.

The private API endpoint for n8n is:

```text
http://100.109.179.86:3000
```

The AWS EC2 n8n host still has to join the same tailnet. On that instance:

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
tailscale ip -4
sudo docker ps                 # find the actual n8n container name
sudo docker exec <n8n-container> node -e \
  "fetch('http://100.109.179.86:3000/api/sessions').then(r=>console.log(r.status)).catch(console.error)"
```

`401` proves the network path works (authentication is required); `200`
requires the `X-Api-Key` header. If the container cannot reach Tailscale,
check that the host has the route and that Docker does not block the
`100.64.0.0/10` range.

Do not enable Tailscale Funnel. Do not open Azure NSG port 3000. Restrict
Tailscale ACLs to the n8n node and administrators.

## n8n workflow

File: `integrations/waha/n8n-workflow.json`

The workflow has four nodes:

1. **WAHA message** — production webhook `POST /webhook/raksharth-waha`,
   Header Auth (header `X-Waha-Source`, value `WAHA_SOURCE_SECRET`),
   responds immediately.
2. **Record in Raksharth** — `POST https://raksharth.vercel.app/api/integrations/waha`,
   Header Auth (`x-raksharth-key`, value `WAHA_INGRESS_SECRET`), bounded
   12 s timeout.
3. **New message?** — continues only when the response has `accepted: true`.
4. **Send acknowledgement** — `POST http://100.109.179.86:3000/api/sendText`,
   Header Auth (`X-Api-Key`, value `WAHA_API_KEY`), replies to the exact
   `payload.from` identifier.

Import, assign the three credentials in n8n's credential manager, then
publish. The repository workflow already contains the Azure Tailscale address;
replace it only if the tailnet address changes. The n8n webhook returned `404`
until the workflow is imported and active.

Do not embed secrets in the workflow JSON. n8n credentials hold them.

Filtering (outgoing messages, groups, broadcasts, media, empty text) is
enforced once in the Vercel ingress, which is the single source of truth. n8n
must not duplicate that logic.

## Environment variables

Vercel (server-side unless prefixed `NEXT_PUBLIC_`):

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase key |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Legacy anon-key fallback |
| `NEXT_PUBLIC_APP_URL` | `https://raksharth.vercel.app` |
| `SUPABASE_SECRET_KEY` | Server-only key for the machine ingress |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` | Companion provider |
| `GOOGLE_MAPS_API_KEY` | Optional place search |
| `WAHA_INGRESS_SECRET` | Authenticates n8n → Vercel ingress |
| `WAHA_OWNER_ID` | Supabase auth user that receives enquiries |
| `WAHA_SESSION` | Expected WAHA session name (`default`) |

Azure VM (`/home/azureuser/whatsapp-waha/.env`):

| Name | Purpose |
|---|---|
| `WAHA_API_KEY` | Client key for WAHA REST API |
| `WAHA_DASHBOARD_USERNAME` / `WAHA_DASHBOARD_PASSWORD` | Dashboard login |
| `WHATSAPP_SWAGGER_USERNAME` / `WHATSAPP_SWAGGER_PASSWORD` | Swagger login |
| `WAHA_SOURCE_SECRET` | Webhook source header shared with n8n |

n8n credentials (never in Git):

| Credential | Header | Value source |
|---|---|---|
| WAHA webhook auth | `X-Waha-Source` | `WAHA_SOURCE_SECRET` on the VM |
| Raksharth ingress auth | `x-raksharth-key` | `WAHA_INGRESS_SECRET` in Vercel |
| WAHA API auth | `X-Api-Key` | `WAHA_API_KEY` on the VM |

`WAHA_INGRESS_SECRET` and `WAHA_SOURCE_SECRET` are different secrets with
different directions. Never interchange them.

## Message lifecycle

1. WAHA receives a direct text message and emits a `message` event.
2. WAHA POSTs it to n8n with `X-Waha-Source`.
3. n8n verifies the header, forwards the body to the Vercel ingress with
   `x-raksharth-key`.
4. The ingress verifies the key, content length, JSON, event type, session,
   sender format (`@c.us` or `@lid`), `fromMe: false`, presence of text, and
   absence of media.
5. `rk_ingest_whatsapp(owner, external_id, chat_id, body)` records the message
   once. A repeated delivery with the same WAHA message id returns
   `accepted: false` and no second enquiry or reply.
6. The ingress returns `{ accepted, reply }`.
7. n8n sends `reply` to the original `payload.from` through Azure WAHA.
8. The owner converts the enquiry into an opportunity in the app; pricing and
   approval stay manual and deterministic.

Incoming `@lid` identifiers are stored and used verbatim for the reply. They
are not phone numbers and must not be truncated to digits.

## Testing

Local:

```bash
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

The `tests/waha-event.test.mjs` suite covers `@c.us`, `@lid`, groups,
newsletters, status broadcasts, `@s.whatsapp.net`, outgoing events, media,
empty text, malformed senders, and non-message events.
`tests/waha.test.mjs` covers durable idempotency at the database level.

Azure:

```bash
docker compose ps
docker inspect waha --format '{{.HostConfig.RestartPolicy.Name}} {{range .Mounts}}{{.Name}} {{end}}'
curl -s -o /dev/null -w '%{http_code}\n' -H "X-Api-Key: $KEY" http://127.0.0.1:3000/api/sessions
ss -ltn | grep ':3000'     # must show 127.0.0.1 only
```

End-to-end (authorized test phone):

1. Send a text to the linked Raksharth number.
2. Confirm one n8n execution and one new enquiry in Communication.
3. Confirm exactly one acknowledgement.
4. Replay the same WAHA message id; confirm no duplicate enquiry or reply.
5. Close the laptop SSH tunnel; repeat steps 1–3 to prove independence.

## Troubleshooting

- **401 from WAHA** — key mismatch/quoting. Use the plain `.env` key.
- **n8n webhook 404** — workflow not imported or not published.
- **401 at the Vercel ingress** — `x-raksharth-key` does not match
  `WAHA_INGRESS_SECRET`.
- **400 with a valid key** — payload failed validation (group, media, empty
  text, `fromMe`, unsupported sender, wrong session).
- **`accepted: false`** — duplicate WAHA message id or a filtered event.
- **Session `FAILED`** — inspect the dashboard/logs; restart the session
  (`POST /api/sessions/default/restart`). Only logout and re-pair if WhatsApp
  reports the device was unlinked.
- **`server returned error 463/475`** — WhatsApp Reachout Timelock or Message
  Capping. Do not restart or re-pair; wait for the enforcement window to end.
- **Tailscale unreachable from n8n** — verify both nodes are in the same
  tailnet, `tailscale serve status` on Azure, and container routing on AWS.

## Safe operations

Restart WAHA without losing the session:

```bash
cd ~/whatsapp-waha
docker compose restart waha
# or: docker restart waha
docker compose ps
```

Never run `docker compose down -v`, `docker volume rm whatsapp-waha_waha_sessions`,
or `docker system prune --volumes`.

Credential rotation:

1. Generate a new secret on the VM (do not paste it into chat or Git).
2. Update the VM `.env` and run `docker compose up -d` (recreates the
   container but keeps volumes).
3. Update the matching n8n credential and the session webhook header if the
   source secret changed (`PUT /api/sessions/default`).
4. For `WAHA_INGRESS_SECRET`, update Vercel's environment variable and redeploy,
   then update n8n.
5. Verify `WORKING` and a self-send before declaring success.

Do not log out the WhatsApp session to rotate credentials.

## Decommissioning the Render WAHA prototype

The Render service `raksharth-waha` is not part of the runtime path. It has no
persistent disk and its session was never authenticated. After the Azure path
passes end-to-end testing, suspend or delete that Render service only. Do not
touch other Render resources, the Azure VM, the AWS EC2 instance, or Supabase.

## Cost and limitations

- The Azure VM, disk, and public IP consume Azure for Students credit. They
  are not permanently free. Keep the spending limit enabled and monitor cost.
- Tailscale is on its free personal plan; no Funnel or paid features.
- Vercel, Supabase, and n8n remain on their existing plans.
- No new paid infrastructure is required for this migration.
- WAHA is an unofficial WhatsApp client. The session can be restricted or
  disconnected by WhatsApp. Treat this as a hackathon MVP, not a Meta-approved
  WhatsApp Business integration.
- The Azure VM is a single point of failure. Restarting it briefly interrupts
  the gateway; the session resumes from the persistent volume.
- The n8n workflow and WAHA credential assignment are manual because n8n runs
  on an AWS host outside this repository's deployment access.

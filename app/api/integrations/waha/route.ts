import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const event = z.object({
  event: z.literal('message'),
  session: z.string().min(1).max(80),
  payload: z.object({
    id: z.string().min(1).max(300),
    from: z.string().regex(/^\d+@c\.us$/),
    fromMe: z.literal(false),
    body: z.string().trim().min(1).max(2000),
    hasMedia: z.literal(false),
  }),
});

export async function POST(request: Request) {
  const secret = process.env.WAHA_INGRESS_SECRET;
  const owner = process.env.WAHA_OWNER_ID;
  const serverKey = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !owner || !serverKey) return new Response('Integration unavailable', { status: 503 });
  const supplied = request.headers.get('x-raksharth-key') || '';
  const expectedHash = createHash('sha256').update(secret).digest();
  const suppliedHash = createHash('sha256').update(supplied).digest();
  if (!timingSafeEqual(expectedHash, suppliedHash)) return new Response('Unauthorized', { status: 401 });
  if (Number(request.headers.get('content-length')) > 16_384) return new Response('Event too large', { status: 413 });
  const raw = await request.text();
  if (raw.length > 16_384) return new Response('Event too large', { status: 413 });
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return new Response('Invalid JSON', { status: 400 }); }
  const result = event.safeParse(parsed);
  if (!result.success || result.data.session !== (process.env.WAHA_SESSION || 'default'))
    return Response.json({ accepted: false, reply: null });
  const { id, from, body } = result.data.payload;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serverKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc('rk_ingest_whatsapp', {
    p_owner: owner, p_external_id: id, p_chat_id: from, p_body: body,
  });
  if (error) return new Response('Unable to record enquiry', { status: 503 });
  return Response.json({ accepted: data, reply: data ? 'Thanks for your message. We have received your enquiry and will review it shortly.' : null });
}

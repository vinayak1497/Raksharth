import { z } from "zod";

/**
 * WAHA direct-chat identifiers.
 *
 * WhatsApp now issues hidden LID identifiers for many direct chats, so a
 * customer message can arrive as either `919000000000@c.us` (phone number) or
 * `123456789012345@lid` (Linked ID). Both are direct chats and must be
 * accepted. Groups (`@g.us`), channels (`@newsletter`) and status broadcasts
 * are deliberately excluded.
 *
 * The full identifier is preserved for replies: WAHA accepts @lid in
 * /api/sendText and resolves it to the correct conversation.
 */
export const DIRECT_CHAT_ID = /^\d+@(c\.us|lid)$/;

export function isDirectChatId(value) {
  return typeof value === "string" && DIRECT_CHAT_ID.test(value);
}

export const wahaMessageEvent = z.object({
  event: z.literal("message"),
  session: z.string().min(1).max(80),
  payload: z.object({
    id: z.string().min(1).max(300),
    from: z.string().regex(DIRECT_CHAT_ID),
    fromMe: z.literal(false),
    body: z.string().trim().min(1).max(2000),
    hasMedia: z.literal(false),
  }),
});

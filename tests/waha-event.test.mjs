import { test } from "node:test";
import assert from "node:assert/strict";
import { wahaMessageEvent, isDirectChatId } from "../lib/waha-event.mjs";

const message = (payload = {}) => ({
  event: "message",
  session: "default",
  payload: {
    id: "true_919000000000@c.us_AAAAAAAAAAAAAAAA",
    from: "919000000000@c.us",
    fromMe: false,
    body: "Can you make 12 boxes?",
    hasMedia: false,
    ...payload,
  },
});

test("accepts a @c.us direct message", () => {
  const result = wahaMessageEvent.safeParse(message());
  assert.equal(result.success, true);
  assert.equal(result.data.payload.from, "919000000000@c.us");
});

test("accepts a @lid direct message and preserves the full identifier", () => {
  const result = wahaMessageEvent.safeParse(
    message({ id: "true_123456789012345@lid_BBBBBBBB", from: "123456789012345@lid" }),
  );
  assert.equal(result.success, true);
  assert.equal(result.data.payload.from, "123456789012345@lid");
});

test("rejects group messages", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ from: "123456789012345@g.us" })).success, false);
});

test("rejects newsletters and status broadcasts", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ from: "123456789012345@newsletter" })).success, false);
  assert.equal(wahaMessageEvent.safeParse(message({ from: "status@broadcast" })).success, false);
});

test("rejects internal @s.whatsapp.net identifiers", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ from: "123456789012345@s.whatsapp.net" })).success, false);
});

test("rejects outgoing (fromMe) events", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ fromMe: true })).success, false);
});

test("rejects media messages and empty text", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ hasMedia: true })).success, false);
  assert.equal(wahaMessageEvent.safeParse(message({ body: "   " })).success, false);
});

test("rejects missing or malformed senders", () => {
  assert.equal(wahaMessageEvent.safeParse(message({ from: "" })).success, false);
  assert.equal(wahaMessageEvent.safeParse(message({ from: "919000000000" })).success, false);
  assert.equal(isDirectChatId(undefined), false);
});

test("rejects non-message events and missing ids", () => {
  assert.equal(wahaMessageEvent.safeParse({ ...message(), event: "message.any" }).success, false);
  assert.equal(wahaMessageEvent.safeParse(message({ id: "" })).success, false);
});

test("direct-chat helper matches exactly the supported identifiers", () => {
  assert.equal(isDirectChatId("919000000000@c.us"), true);
  assert.equal(isDirectChatId("123456789012345@lid"), true);
  assert.equal(isDirectChatId("919000000000"), false);
  assert.equal(isDirectChatId("919000000000@c.us.extra"), false);
});

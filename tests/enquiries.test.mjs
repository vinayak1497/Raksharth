import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, owner, command, workspace } from "./database.mjs";
test("An incoming message creates one unpriced draft with retained requirements", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await owner(db);
  await command(db, "demo");
  await command(db, "message", {
    text: "Need 20 boxes for an event",
    mode: "Incoming enquiry",
  });
  const message = (await workspace(db)).events.find(
    (e) => e.kind === "message",
  );
  const convert = () =>
    db.query("select public.rk_convert_enquiry($1,$2,$3,$4) as id", [
      message.id,
      "Gift enquiry",
      20,
      randomUUID(),
    ]);
  const { id } = (await convert()).rows[0];
  assert.equal((await convert()).rows[0].id, id);
  const w = await workspace(db);
  const o = w.opportunities.find((o) => o.id === id);
  assert.equal(o.price, null);
  assert.equal(o.notes, message.detail.text);
  assert.equal(o.assessment.classification, "Insufficient information");
  await assert.rejects(
    command(db, "transaction", {
      kind: "Advance",
      opportunity: id,
      amount: "1",
    }),
  );
  await assert.rejects(command(db, "approve", { opportunity: id }));
  const known = w.opportunities.find((o) => o.price);
  const grouped = await db.query(
    "select public.rk_combined($1) as assessment",
    [[id, known.id]],
  );
  assert.equal(grouped.rows[0].assessment.revenue, null);
});

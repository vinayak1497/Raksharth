import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, owner, command, workspace } from "./database.mjs";
test("Transactional bakery lifecycle and isolation", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const first = await owner(db);
  await command(db, "demo");
  let w = await workspace(db);
  const [a, b, c] = ["A", "B", "C"].map((k) =>
    w.opportunities.find((o) => o.name.startsWith("Order " + k)),
  );
  const act = (opportunity, name, extra = {}) =>
    command(db, name, { opportunity, ...extra });
  await t.test("₹7,000 independently covers B and C, A requires ₹5,000", () => {
    assert.equal(w.balance.cash, 700000);
    assert.deepEqual(
      [a, b, c].map((o) => [o.assessment.contribution, o.assessment.gap]),
      [
        [800000, 500000],
        [900000, 0],
        [600000, 0],
      ],
    );
  });
  await t.test(
    "combined selection correctly identifies shared funding gap",
    async () => {
      const result = await db.query("select public.rk_combined($1) as a", [
        [b.id, c.id],
      ]);
      assert.equal(result.rows[0].a.gap, 300000);
      await assert.rejects(
        db.query("select public.rk_combined($1)", [[b.id, b.id]]),
      );
    },
  );
  await t.test("hypothetical advance changes only the simulation", async () => {
    const res = await db.query(
      "select public.rk_simulate('20000',1,'12000','12000','6000',$1) as s",
      [a.id],
    );
    assert.equal(res.rows[0].s.classification, "Feasible");
    await assert.rejects(act(a.id, "approve"));
    assert.equal((await workspace(db)).balance.cash, 700000);
  });
  await t.test("approval reserves funds against competing orders", async () => {
    await act(b.id, "approve");
    await assert.rejects(act(c.id, "approve"));
    await act(b.id, "convert");
    await assert.rejects(act(b.id, "convert"));
    await act(b.id, "invoice");
    await assert.rejects(act(b.id, "invoice"));
  });
  await t.test(
    "partial payment, replay, refund, expense and cash reconciliation",
    async () => {
      const token = randomUUID();
      const p = { opportunity: b.id, kind: "Payment", amount: "5000" };
      const result = await command(db, "transaction", p, token);
      assert.equal(await command(db, "transaction", p, token), result);
      await assert.rejects(
        command(db, "transaction", { ...p, amount: "5001" }, token),
      );
      await act(b.id, "transaction", { kind: "Refund", amount: "500" });
      await act(b.id, "transaction", { kind: "Expense", amount: "6000" });
      await act(b.id, "fulfil");
      w = await workspace(db);
      assert.equal(w.balance.cash, 550000);
      assert.equal(w.balance.committed, 0);
      assert.equal(w.opportunities.find((o) => o.id === b.id).received, 450000);
      assert.equal(w.invoices[0].amount, 1500000);
      assert.ok(
        w.events.some(
          (e) => e.kind === "approve" && e.detail.version === "1.1",
        ),
      );
    },
  );
  await t.test(
    "a different tenant cannot read or write the first owner’s records",
    async () => {
      await owner(db);
      await command(db, "onboard", { name: "Other" });
      assert.deepEqual((await workspace(db)).opportunities, []);
      assert.deepEqual(
        (
          await db.query("select * from public.rk_opportunities where id=$1", [
            b.id,
          ])
        ).rows,
        [],
      );
      await assert.rejects(act(b.id, "invoice"));
      await assert.rejects(db.query("update public.rk_business set name='x'"));
      await owner(db, first);
      assert.equal((await workspace(db)).transactions.length, 3);
    },
  );
});

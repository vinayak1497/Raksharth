import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { database, owner, command, workspace } from "./database.mjs";
test("Independent fixture classifications and working capital edge cases", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const cases = JSON.parse(await readFile("research/scenarios.json", "utf8"));
  for (const s of cases) {
    await t.test(s.id, async () => {
      const p = s.inputs;
      const row = (
        await db.query("select rk_private.assess($1,$2,$3,$4,$5) as result", [
          p.revenue,
          p.cost,
          p.upfront,
          p.liquid,
          p.capacity,
        ])
      ).rows[0].result;
      for (const [key, val] of Object.entries(s.expected))
        assert.equal(row[key], val);
    });
  }
  await owner(db);
  await command(db, "demo");
  const a = (await workspace(db)).opportunities.find((o) =>
    o.name.startsWith("Order A"),
  );
  await t.test(
    "Recorded advance enters available cash once; spent costs reduce remaining funding requirement",
    async () => {
      await command(db, "transaction", {
        opportunity: a.id,
        kind: "Advance",
        amount: "6000",
      });
      await command(db, "transaction", {
        opportunity: a.id,
        kind: "Expense",
        amount: "1000",
      });
      let w = await workspace(db);
      const review = w.opportunities.find((o) => o.id === a.id).assessment;
      assert.equal(review.cash, 1200000);
      assert.equal(review.upfront, 1100000);
      assert.equal(review.classification, "Feasible");
      await command(db, "approve", { opportunity: a.id });
      w = await workspace(db);
      assert.equal(w.balance.liquid, 100000);
    },
  );
  await t.test("CSV batch is atomic and repeatable", async () => {
    const batch = randomUUID();
    const submit = (rows, key) =>
      db.query("select public.rk_import('transaction',$1,$2)", [
        JSON.stringify(rows),
        key,
      ]);
    const before = (await workspace(db)).transactions.length;
    await assert.rejects(
      submit(
        [
          { kind: "Expense", amount: "15.30" },
          { kind: "Expense", amount: "-1" },
        ],
        randomUUID(),
      ),
    );
    assert.equal((await workspace(db)).transactions.length, before);
    const rows = [
      { kind: "Expense", amount: "15.30" },
      { kind: "Expense", amount: "1.05" },
    ];
    await submit(rows, batch);
    await submit(rows, batch);
    assert.equal((await workspace(db)).transactions.length, before + 2);
  });
  await t.test(
    "Unconfirmed percentage never affects cash; discounted revenue and dated entries remain exact",
    async () => {
      const id = await command(db, "opportunity", {
        name: "Bulk",
        qty: 3,
        price: "10.15",
        discount: "1.05",
        cost: "8.90",
        upfront: "5.00",
        promised_advance: "30",
        probability: "50",
        acquisition: "1.05",
      });
      const w = await workspace(db);
      const o = w.opportunities.find((o) => o.id === id);
      assert.equal(o.assessment.revenue, 2940);
      assert.equal(o.assessment.contribution, 2050);
      assert.equal(o.promised_advance_bps, 3000);
      assert.equal(o.acquisition, 105);
      assert.equal(o.received, 0);
      await assert.rejects(
        command(db, "transaction", {
          kind: "Expense",
          amount: "100",
          occurred_on: "2999-01-01",
        }),
      );
    },
  );
  await t.test(
    "Onboarding optional catalogue item and capacity reservations",
    async () => {
      await owner(db);
      await command(db, "onboard", {
        name: "Workshop",
        opening: "500",
        reserve: "0",
        commitments: "0",
        profile: {
          product_name: "Box",
          product_price: "20",
          product_stock: "1",
        },
      });
      let w = await workspace(db);
      const p = w.products[0];
      const op = {
        name: "Boxes",
        qty: 1,
        price: "20",
        cost: "5",
        upfront: "5",
        product: p.id,
      };
      const x = await command(db, "opportunity", op),
        y = await command(db, "opportunity", op);
      await command(db, "approve", { opportunity: x });
      await assert.rejects(command(db, "approve", { opportunity: y }));
      await command(db, "convert", { opportunity: x });
      w = await workspace(db);
      assert.equal(w.products[0].stock, 0);
      assert.equal(
        w.opportunities.find((o) => o.id === y).assessment.classification,
        "Operationally constrained",
      );
    },
  );
});

import Link from "next/link";
import { type Workspace, money, date } from "@/lib/types";
import { Metrics, Table } from "./ui";
export function CustomerSummary({ w, id }: { w: Workspace; id: string }) {
  const ops = new Map(
    w.opportunities.filter((o) => o.customer === id).map((o) => [o.id, o]),
  );
  const orders = new Map(
    w.orders.filter((r) => ops.has(r.opportunity)).map((r) => [r.id, r]),
  );
  const invoices = w.invoices.filter((i) => orders.has(i.order_id));
  const billed = invoices.reduce((n, i) => n + i.amount, 0);
  const due = invoices.reduce(
    (n, i) =>
      n + i.amount - ops.get(orders.get(i.order_id)!.opportunity)!.received,
    0,
  );
  const entries = w.transactions.filter(
    (t) => t.opportunity && ops.has(t.opportunity),
  );
  return (
    <>
      <Metrics
        items={[
          ["Billed purchases", money(billed)],
          [
            "Average invoice",
            money(
              invoices.length ? Math.round(billed / invoices.length) : null,
            ),
          ],
          ["Outstanding invoices", money(due)],
        ]}
      />
      <h2>Invoices</h2>
      <Table
        headers={["Invoice", "Due", "Billed", "Order"]}
        rows={invoices.map((i) => [
          <Link key={i.id} href={"/invoice/" + i.id}>
            INV-{String(i.number).padStart(4, "0")}
          </Link>,
          date(i.due),
          money(i.amount),
          <Link key="order" href={"/orders/" + i.order_id}>
            {ops.get(orders.get(i.order_id)!.opportunity)?.name}
          </Link>,
        ])}
      />
      <h2>Payment and expense history</h2>
      <Table
        headers={["Date", "Type", "Amount", "Method"]}
        rows={entries.map((t) => [
          date(t.occurred_on),
          t.kind,
          money(t.amount),
          t.method,
        ])}
      />
    </>
  );
}

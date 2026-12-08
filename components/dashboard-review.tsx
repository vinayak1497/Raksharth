import Link from "next/link";
import { money, type Workspace } from "@/lib/types";
import { salesPeriods, inRange } from "@/lib/reports";
import { today } from "@/lib/forecast";
import { Field } from "./form";
export function DashboardReview({
  w,
  q,
}: {
  w: Workspace;
  q: Record<string, string>;
}) {
  const months = salesPeriods(w, q.from, q.to);
  const max = Math.max(1, ...months.flatMap(([, m]) => [m.billed, m.expenses]));
  const open = w.orders.filter((r) => r.status !== "Fulfilled");
  const unpaid = w.invoices.filter(
    (i) =>
      i.amount >
      (w.opportunities.find(
        (o) => o.id === w.orders.find((r) => r.id === i.order_id)?.opportunity,
      )?.received ?? 0),
  );
  const billed = w.invoices.filter((i) => inRange(i.created_at, q.from, q.to));
  let contribution = 0;
  let known = billed.length > 0;
  for (const i of billed) {
    const o = w.opportunities.find(
      (o) => o.id === w.orders.find((r) => r.id === i.order_id)?.opportunity,
    )!;
    known &&= w.transactions.some(
      (t) => t.opportunity === o.id && t.kind === "Expense",
    );
    contribution += i.amount - o.spent;
  }
  return (
    <>
      <h2>Sales and expenses</h2>
      <form className="filter">
        <Field name="from" label="From" type="date" value={q.from} />
        <Field name="to" label="To" type="date" value={q.to} />
        <button className="secondary">Apply date range</button>
      </form>
      {months.length ? (
        <section className="panel">
          <div className="chart-key">
            <b>Billed sales</b>
            <span>Paid expenses</span>
          </div>
          {months.map(([k, m]) => (
            <div key={k} className="month-bars">
              <b>{k}</b>
              <div>
                <span style={{ width: (m.billed / max) * 100 + "%" }} />
                <i style={{ width: (m.expenses / max) * 100 + "%" }} />
              </div>
              <small>
                {money(m.billed)} / {money(m.expenses)}
              </small>
            </div>
          ))}
          <p>
            Recorded contribution for invoices issued in this period, using
            linked costs recorded to date: {money(known ? contribution : null)}.
          </p>
        </section>
      ) : (
        <p>No billed sales or cash movements in this period.</p>
      )}
      <h2>Operations requiring attention</h2>
      <div className="menu-links">
        <Link href="/orders">{open.length} orders in production</Link>
        <Link href="/finance/invoices">
          {unpaid.filter((i) => i.due < today()).length} overdue invoices
        </Link>
        <Link href="/inventory">
          {w.products.filter((p) => p.stock === 0).length} items out of stock
        </Link>
        <Link href="/approvals">Review approvals</Link>
      </div>
    </>
  );
}

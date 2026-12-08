import { money, type Workspace } from "@/lib/types";
import { Table, Disclosure } from "./ui";
import { BreakEven } from "./break-even";
export function ProfitBreakdown({ w }: { w: Workspace }) {
  const groups = {
    Product: new Map<
      string,
      {
        name: string;
        amount: number;
        cost: number;
        qty: number;
        complete: boolean;
      }
    >(),
    Customer: new Map<
      string,
      {
        name: string;
        amount: number;
        cost: number;
        qty: number;
        complete: boolean;
      }
    >(),
  };
  for (const inv of w.invoices) {
    const o = w.opportunities.find(
      (o) => o.id === w.orders.find((r) => r.id === inv.order_id)?.opportunity,
    );
    if (!o) continue;
    const recorded = w.transactions.some(
      (t) => t.opportunity === o.id && t.kind === "Expense",
    );
    for (const k of ["Product", "Customer"] as const) {
      const name =
        (k === "Product"
          ? w.products.find((p) => p.id === o.product)
          : w.customers.find((c) => c.id === o.customer)
        )?.name || "Unlinked";
      const key = (k === "Product" ? o.product : o.customer) || "unlinked";
      const sum = groups[k].get(key) || {
        name,
        amount: 0,
        cost: 0,
        qty: 0,
        complete: true,
      };
      sum.amount += inv.amount;
      sum.cost += o.spent;
      sum.qty += o.qty;
      sum.complete &&= recorded;
      groups[k].set(key, sum);
    }
  }
  return (
    <>
      {(["Product", "Customer"] as const).map((k) => (
        <section key={k}>
          <h2>{k} contribution</h2>
          <Table
            headers={[
              k,
              "Quantity",
              "Billed revenue",
              "Recorded cost",
              "Recorded contribution",
              "Margin",
            ]}
            rows={Array.from(groups[k], ([, s]) => [
              s.name,
              s.qty,
              money(s.amount),
              money(s.complete ? s.cost : null),
              money(s.complete ? s.amount - s.cost : null),
              s.complete && s.amount > 0
                ? (((s.amount - s.cost) / s.amount) * 100).toFixed(1) + "%"
                : "Unknown",
            ])}
          />
        </section>
      ))}
      <Disclosure title="Calculate break-even quantity">
        <BreakEven />
      </Disclosure>
    </>
  );
}

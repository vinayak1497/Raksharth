import { notFound } from "next/navigation";
import Link from "next/link";
import { context } from "@/lib/server";
import { money, date } from "@/lib/types";
import { PrintButton } from "@/components/printer";
import { Table, Metrics } from "@/components/ui";
export default async function Invoice({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { w } = await context();
  const i = w.invoices.find((i) => i.id === id);
  if (!i) notFound();
  const r = w.orders.find((r) => r.id === i.order_id)!;
  const o = w.opportunities.find((o) => o.id === r.opportunity)!;
  const c = w.customers.find((c) => c.id === o.customer);
  return (
    <main className="invoice">
      <div className="actions noprint">
        <Link href={"/orders/" + r.id}>Back to order</Link>
        <PrintButton />
      </div>
      <p>{w.business?.name}</p>
      <h1>Invoice INV-{String(i.number).padStart(4, "0")}</h1>
      <p>
        Billed to {c?.name || "Customer"}
        {c?.contact ? " · " + c.contact : ""}
      </p>
      <p>Payment due {date(i.due)}</p>
      <Table
        headers={[
          "Description",
          "Quantity",
          "Unit price",
          "Discount",
          "Line total",
        ]}
        rows={[
          [o.name, o.qty, money(o.price), money(o.discount), money(i.amount)],
        ]}
      />
      <Metrics
        items={[
          ["Total", money(i.amount)],
          ["Payments less refunds", money(o.received)],
          ["Balance due", money(i.amount - o.received)],
        ]}
      />
      {o.payment_terms && <p>Payment terms · {o.payment_terms}</p>}
      {w.business?.demo && <small>Fictional demonstration invoice</small>}
    </main>
  );
}

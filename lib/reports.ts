import { money, rupees, type Workspace } from "./types";
import { projection, today } from "./forecast";
export const reportNames = {
  transactions: "Cash transactions",
  opportunities: "Opportunity assessments",
  sales: "Revenue and expenses",
  orders: "Order performance",
  invoices: "Outstanding payments",
  inventory: "Inventory snapshot",
  recommendations: "Financial recommendations",
  forecast: "Cash-flow forecast",
} as const;
export type ReportKind = keyof typeof reportNames;
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const localDay = (s: string) =>
  s.length === 10 ? s : dayFormat.format(new Date(s));
export function inRange(value: string, from?: string, to?: string) {
  const day = localDay(value);
  return (!from || day >= from) && (!to || day <= to);
}
export function salesPeriods(w: Workspace, from?: string, to?: string) {
  const rows = new Map<
    string,
    { billed: number; expenses: number; inflow: number; outflow: number }
  >();
  function bucket(day: string) {
    const month = localDay(day).slice(0, 7);
    let row = rows.get(month);
    if (!row) {
      row = { billed: 0, expenses: 0, inflow: 0, outflow: 0 };
      rows.set(month, row);
    }
    return row;
  }
  for (const i of w.invoices)
    if (inRange(i.created_at, from, to))
      bucket(i.created_at).billed += i.amount;
  for (const t of w.transactions) {
    if (!inRange(t.occurred_on, from, to)) continue;
    const r = bucket(t.occurred_on);
    if (t.kind === "Expense") r.expenses += t.amount;
    if (["Expense", "Refund"].includes(t.kind)) r.outflow += t.amount;
    else r.inflow += t.amount;
  }
  return [...rows].sort(([a], [b]) => a.localeCompare(b));
}
export function report(
  w: Workspace,
  kind: ReportKind,
  from?: string,
  to?: string,
): { headers: string[]; rows: (string | number | null)[][] } {
  const opportunities = new Map(w.opportunities.map((o) => [o.id, o]));
  const orders = new Map(w.orders.map((o) => [o.id, o]));
  switch (kind) {
    case "sales":
      return {
        headers: [
          "Month",
          "Billed sales INR",
          "Paid expenses INR",
          "Cash in INR",
          "Cash out INR",
        ],
        rows: salesPeriods(w, from, to).map(([m, v]) => [
          m,
          rupees(v.billed),
          rupees(v.expenses),
          rupees(v.inflow),
          rupees(v.outflow),
        ]),
      };
    case "transactions":
      return {
        headers: [
          "occurred_on",
          "kind",
          "category",
          "method",
          "amount",
          "opportunity",
        ],
        rows: w.transactions
          .filter((t) => inRange(t.occurred_on, from, to))
          .map((t) => [
            t.occurred_on,
            t.kind,
            t.category,
            t.method,
            rupees(t.amount),
            t.opportunity,
          ]),
      };
    case "opportunities":
      return {
        headers: [
          "Opportunity",
          "Stage",
          "Estimated revenue INR",
          "Contribution INR",
          "Shortfall INR",
          "Classification",
        ],
        rows: w.opportunities
          .filter((o) => inRange(o.created_at, from, to))
          .map((o) => [
            o.name,
            o.stage,
            rupees(o.assessment.revenue),
            rupees(o.assessment.contribution),
            rupees(o.assessment.gap),
            o.assessment.classification,
          ]),
      };
    case "orders":
      return {
        headers: [
          "Order",
          "Created",
          "Status",
          "Billed INR",
          "Recorded direct costs INR",
          "Recorded contribution INR",
        ],
        rows: w.orders
          .filter((r) => inRange(r.created_at, from, to))
          .map((r) => {
            const o = opportunities.get(r.opportunity)!;
            const i = w.invoices.find((i) => i.order_id === r.id);
            const known = w.transactions.some(
              (t) => t.opportunity === o.id && t.kind === "Expense",
            );
            return [
              o.name,
              localDay(r.created_at),
              r.status,
              rupees(i?.amount),
              rupees(known ? o.spent : null),
              rupees(known && i ? i.amount - o.spent : null),
            ];
          }),
      };
    case "invoices":
      return {
        headers: [
          "Invoice",
          "Due date",
          "Order",
          "Billed INR",
          "Current outstanding INR",
        ],
        rows: w.invoices
          .filter((i) => inRange(i.due, from, to))
          .flatMap((i) => {
            const o = opportunities.get(orders.get(i.order_id)!.opportunity)!;
            return i.amount > o.received
              ? [
                  [
                    i.number,
                    i.due,
                    o.name,
                    rupees(i.amount),
                    rupees(i.amount - o.received),
                  ],
                ]
              : [];
          }),
      };
    case "inventory":
      return {
        headers: [
          "Product",
          "Unit selling price INR",
          "Estimated unit cost INR",
          "Stock",
        ],
        rows: w.products.map((p) => [
          p.name,
          rupees(p.price),
          rupees(p.cost),
          p.stock ?? "Untracked",
        ]),
      };
    case "recommendations":
      return {
        headers: ["Date", "Record", "Evidence"],
        rows: w.events
          .filter(
            (e) =>
              ["assistant", "evaluate", "approve", "Assessment"].includes(
                e.kind,
              ) && inRange(e.created_at, from, to),
          )
          .map((e) => [
            localDay(e.created_at),
            e.kind,
            String(
              e.detail.text ||
                [
                  e.detail.classification,
                  "contribution " +
                    money(
                      e.detail.contribution == null
                        ? null
                        : Number(e.detail.contribution),
                    ),
                  "gap " +
                    (e.detail.gap == null
                      ? "unknown"
                      : money(Number(e.detail.gap))),
                ].join(" · "),
            ),
          ]),
      };
    case "forecast": {
      const start = today(),
        horizon =
          to && Number.isFinite(Date.parse(to))
            ? Math.min(
                365,
                Math.max(
                  1,
                  Math.ceil((Date.parse(to) - Date.parse(start)) / 86400000),
                ),
              )
            : 30;
      return {
        headers: [
          "Forecast date",
          "Estimated flow INR",
          "Projected balance INR",
        ],
        rows: projection(w, horizon)
          .filter((p) => inRange(p.day, from, to))
          .map((p) => [p.day, rupees(p.delta), rupees(p.balance)]),
      };
    }
  }
}

import { Receipt } from "./receipt";
import { DashboardReview } from "./dashboard-review";
import Link from "next/link";
import { ProfitBreakdown } from "./profitability";
import { ImportForm } from "./import";
import { money, ranked, totals, date, type Workspace } from "@/lib/types";
import { projection, today } from "@/lib/forecast";
import { Heading, Metrics, Table, Disclosure, Badge } from "./ui";
import {
  EntryForm,
  OpportunityList,
  History,
  Simulation,
  OpAction,
} from "./opportunities";
import { Form, Hidden, Field } from "./form";
export function FinanceMetrics({ w }: { w: Workspace }) {
  const m = totals(w);
  return (
    <Metrics
      items={[
        ["Available cash", money(w.balance?.cash)],
        ["Billed revenue", money(m.billed)],
        ["Recorded expenses", money(m.expenses)],
        ["Invoice receivables", money(m.unpaid)],
      ]}
    />
  );
}
export function Dashboard({
  w,
  q,
}: {
  w: Workspace;
  q: Record<string, string>;
}) {
  const best = ranked(w)[0];
  return (
    <>
      <Heading
        title="Business overview"
        sub={date(new Date().toISOString())}
        action={["New opportunity", "/opportunities/new"]}
      />
      <FinanceMetrics w={w} />
      <div className="split">
        <section className="panel feature-panel">
          <h2>Next opportunity to review</h2>
          {best ? (
            <>
              <Badge text={best.assessment.classification} />
              <h3>
                <Link href={"/opportunities/" + best.id}>{best.name}</Link>
              </h3>
              <p>
                Estimated contribution{" "}
                <b>{money(best.assessment.contribution)}</b> on{" "}
                {money(best.assessment.revenue)} in sales.
              </p>
              <Link href={"/opportunities/" + best.id}>
                Review assessment →
              </Link>
            </>
          ) : (
            <p>Add your first enquiry to evaluate its financial impact.</p>
          )}
        </section>
        <section className="panel">
          <h2>Working capital</h2>
          <dl className="lines">
            {(
              [
                ["Available cash", w.balance?.cash],
                ["Minimum reserve", w.balance?.reserved],
                ["Committed funds", w.balance?.committed],
                ["Unrestricted cash", w.balance?.liquid],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{money(v)}</dd>
              </div>
            ))}
          </dl>
          <Link href="/finance/cash-flow">See cash forecast →</Link>
        </section>
      </div>
      <h2>Opportunity comparison</h2>
      <OpportunityList w={w} />
      <DashboardReview w={w} q={q} />
      <h2>Recent activity</h2>
      <History w={{ ...w, events: w.events.slice(0, 5) }} />
    </>
  );
}
export function Finance({
  w,
  page,
  q,
}: {
  w: Workspace;
  page: string;
  q: Record<string, string>;
}) {
  const m = totals(w);
  if (page === "simulator") {
    const available = ranked(w);
    const o = available.find((x) => x.id === q.id) || available[0];
    return (
      <>
        <Heading
          title="Business simulator"
          sub="Explore a hypothetical order without committing cash."
        />
        <form className="filter">
          <label>
            Starting opportunity
            <select name="id" defaultValue={o?.id}>
              {available.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <button className="secondary">Load estimate</button>
        </form>
        <section className="panel">
          <h2>{o?.name || "Custom scenario"}</h2>
          <Simulation key={o?.id} w={w} o={o} />
        </section>
      </>
    );
  }
  if (page === "transactions") {
    const items = w.transactions.filter(
      (t) =>
        (!q.term ||
          [t.kind, t.category, t.method]
            .join(" ")
            .toLowerCase()
            .includes(q.term.toLowerCase())) &&
        (!q.from || t.occurred_on >= q.from) &&
        (!q.to || t.occurred_on <= q.to),
    );
    return (
      <>
        <Heading
          title="Transactions"
          sub="Owner-recorded cash movements in INR."
        />
        <Disclosure
          title="Record a transaction"
          expanded={!w.transactions.length}
        >
          <EntryForm w={w} />
        </Disclosure>
        <form className="filter">
          <Field name="term" label="Search category or type" value={q.term} />
          <Field name="from" label="From" type="date" value={q.from} />
          <Field name="to" label="To" type="date" value={q.to} />
          <button>Filter</button>
        </form>
        <Table
          headers={[
            "Recorded",
            "Type",
            "Category",
            "Method",
            "Amount",
            "Attachment",
          ]}
          rows={items.map((t) => [
            date(t.occurred_on),
            t.kind,
            t.category,
            t.method,
            money(t.amount),
            <Receipt
              key={t.id}
              id={t.id}
              attached={!!w.receipts?.includes(t.id)}
            />,
          ])}
        />
        <a download className="text-link" href="/api/export?kind=transactions">
          Export transactions CSV
        </a>
        <ImportForm kind="transaction" />
      </>
    );
  }
  if (page === "cash-flow") {
    const days = Math.min(365, Math.max(1, Number(q.days) || 7));
    const points = projection(w, days);
    const negative = points.find(
      (p) => p.balance != null && p.balance < (w.balance?.reserved ?? 0),
    );
    const changed = points.filter(
      (p, i) => p.delta || !i || i === points.length - 1,
    );
    const values = points.map((p) => p.balance ?? 0);
    const low = Math.min(...values, 0),
      span = Math.max(...values) - low || 1;
    return (
      <>
        <Heading
          title="Cash flow"
          sub="Expected invoice receipts follow their due dates. Overdue receipts are excluded until rescheduled."
        />
        <Metrics
          items={[
            ["Cash today", money(w.balance?.cash)],
            ["Immediate commitments", money(w.balance?.committed)],
            ["Expected closing balance", money(points.at(-1)?.balance)],
          ]}
        />
        <form className="filter">
          <Field
            name="days"
            label="Forecast horizon in days"
            type="number"
            step="1"
            min={1}
            value={days}
          />
          <button>Update forecast</button>
        </form>
        <section className="panel">
          <h2>Projected cash balance</h2>
          {w.balance?.committed != null && w.balance?.cash != null && (
            <svg
              className="chart"
              viewBox="0 0 600 125"
              role="img"
              aria-label="Projected cash across selected horizon"
            >
              <line x1="8" x2="592" y1="115" y2="115" stroke="#d8e4df" />
              <polyline
                fill="none"
                stroke="#0c775b"
                strokeWidth="3"
                points={points
                  .map(
                    (p, i) =>
                      8 +
                      (i / (points.length - 1)) * 584 +
                      "," +
                      (115 - (((p.balance ?? 0) - low) / span) * 100),
                  )
                  .join(" ")}
              />
            </svg>
          )}
          <p>
            {negative
              ? "Projected balance falls below the reserve on " +
                date(negative.day) +
                "."
              : "Review the projection alongside your minimum reserve."}
          </p>
          <small>
            Assumes current commitments are paid today. Future receipts are
            uncertain.
          </small>
        </section>
        <Table
          headers={["Date", "Estimated net flow", "Projected balance"]}
          rows={changed.map((p) => [
            date(p.day),
            money(p.delta),
            money(p.balance),
          ])}
        />
      </>
    );
  }
  if (page === "invoices")
    return (
      <>
        <Heading
          title="Invoices and payments"
          sub="Numbered invoices and their owner-reported receipts."
        />
        <Metrics
          items={[
            ["Billed revenue", money(m.billed)],
            ["Outstanding", money(m.unpaid)],
          ]}
        />
        <Table
          headers={[
            "Invoice",
            "Order",
            "Due",
            "Billed",
            "Outstanding",
            "Status",
          ]}
          rows={w.invoices.map((i) => {
            const ord = w.orders.find((r) => r.id === i.order_id)!;
            const o = w.opportunities.find((o) => o.id === ord.opportunity)!;
            const due = i.amount - o.received;
            return [
              "INV-" + String(i.number).padStart(4, "0"),
              <Link key="r" href={"/orders/" + ord.id}>
                {o.name}
              </Link>,
              date(i.due),
              money(i.amount),
              money(due),
              due === 0
                ? "Paid"
                : i.due < today()
                  ? "Overdue"
                  : o.received
                    ? "Partially paid"
                    : "Unpaid",
            ];
          })}
          empty="Open an approved order to generate its invoice."
        />
      </>
    );
  if (page === "profitability")
    return (
      <>
        <Heading
          title="Profitability"
          sub="Compare billed sales and attributable recorded expenses. A missing cost record leaves realized contribution unknown."
        />
        <Table
          headers={[
            "Order",
            "Customer",
            "Billed sales",
            "Recorded direct cost",
            "Recorded contribution",
            "Estimate",
          ]}
          rows={w.orders.map((r) => {
            const o = w.opportunities.find((x) => x.id === r.opportunity)!;
            const inv = w.invoices.find((i) => i.order_id === r.id);
            const known = w.transactions.some(
              (t) => t.opportunity === o.id && t.kind === "Expense",
            );
            return [
              <Link key="r" href={"/orders/" + r.id}>
                {o.name}
              </Link>,
              w.customers.find((c) => c.id === o.customer)?.name || "Unlinked",
              money(inv?.amount),
              money(known ? o.spent : null),
              money(known && inv ? inv.amount - o.spent : null),
              money(o.assessment.contribution),
            ];
          })}
        />
        <ProfitBreakdown w={w} />
        <h2>Expense categories</h2>
        <Table
          headers={["Category", "Recorded outflow"]}
          rows={Object.entries(
            w.transactions
              .filter((t) => t.kind === "Expense")
              .reduce<Record<string, number>>(
                (a, t) => ({
                  ...a,
                  [t.category]: (a[t.category] || 0) + t.amount,
                }),
                {},
              ),
          ).map(([k, v]) => [k, money(v)])}
        />
      </>
    );
  return (
    <>
      <Heading
        title="Financial overview"
        sub="Invoice-based sales and cash movements are tracked separately."
      />
      <FinanceMetrics w={w} />
      <Metrics
        items={[
          ["Opening cash", money(w.business?.opening)],
          ["Other cash income", money(m.income)],
          ["Cash available to commit", money(w.balance?.liquid)],
        ]}
      />
      <div className="menu-links">
        {[
          "transactions",
          "cash-flow",
          "profitability",
          "simulator",
          "invoices",
        ].map((k) => (
          <Link key={k} href={"/finance/" + k}>
            {k.replace("-", " ")} →
          </Link>
        ))}
      </div>
    </>
  );
}
export function OrderPage({ w, id }: { w: Workspace; id?: string }) {
  if (!id || id === "new")
    return (
      <>
        <Heading
          title={id ? "Create an order" : "Orders"}
          sub="Convert an owner-approved opportunity to retain its assessment and cost history."
          action={["Evaluate an opportunity", "/opportunities/new"]}
        />
        <Table
          headers={["Order", "Status", "Invoice"]}
          rows={w.orders.map((r) => [
            <Link key={r.id} href={"/orders/" + r.id}>
              {w.opportunities.find((o) => o.id === r.opportunity)?.name}
            </Link>,
            r.status,
            w.invoices.find((i) => i.order_id === r.id) ? "Issued" : "Pending",
          ])}
        />
        <h2>Approved for conversion</h2>
        {w.opportunities
          .filter((o) => o.stage === "Approved")
          .map((o) => (
            <div key={o.id} className="line">
              <Link href={"/opportunities/" + o.id}>{o.name}</Link>
              <OpAction o={o} action="convert" label="Convert to order" />
            </div>
          ))}
        {!w.opportunities.some((o) => o.stage === "Approved") && (
          <p>Approved opportunities will appear here.</p>
        )}
      </>
    );
  const r = w.orders.find((r) => r.id === id)!;
  const o = w.opportunities.find((o) => o.id === r.opportunity)!;
  const inv = w.invoices.find((i) => i.order_id === id);
  return (
    <>
      <Heading title={o.name} sub={"Order · " + r.status} />
      <Metrics
        items={[
          ["Order value", money(o.assessment.revenue)],
          ["Receipts after refunds", money(o.received)],
          ["Recorded direct costs", money(o.spent)],
        ]}
      />
      <div className="panel">
        <h2>
          {inv
            ? "Invoice INV-" + String(inv.number).padStart(4, "0")
            : "Create invoice"}
        </h2>
        {inv ? (
          <p>
            Due {date(inv.due)} · Outstanding {money(inv.amount - o.received)} ·{" "}
            <Link href={"/invoice/" + inv.id}>Printable invoice</Link>
          </p>
        ) : (
          <Form action="invoice" label="Generate invoice">
            <Hidden name="opportunity" value={o.id} />
            <Field
              name="due"
              label="Invoice due date"
              type="date"
              value={o.due || ""}
            />
          </Form>
        )}
      </div>
      <Disclosure title="Record payment or expense" expanded>
        <EntryForm w={w} o={o} kind={inv ? "Payment" : "Advance"} />
      </Disclosure>
      {r.status !== "Fulfilled" && (
        <OpAction o={o} action="fulfil" label="Mark fulfilled" />
      )}
      <p>
        <Link href={"/opportunities/" + o.id}>
          Original assessment and activity →
        </Link>
      </p>
    </>
  );
}

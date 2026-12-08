import { expectedValue } from "@/lib/analytics.mjs";
import { CustomerSummary } from "./customer-summary";
import { Enquiries } from "./communications";
import { ReportView } from "./report-view";
import { Combined } from "./combined";
import { Discovery } from "./discovery";
import { ImportForm } from "./import";
import Link from "next/link";
import { money, rupees, date, ranked, type Workspace } from "@/lib/types";
import { today } from "@/lib/forecast";
import { Heading, Metrics, Table, Disclosure } from "./ui";
import { Form, Field, Pick, Hidden } from "./form";
import { OpportunityList, OpAction, History } from "./opportunities";
import { Assistant } from "./assistant";
export function Operations({
  w,
  page,
  id,
  q,
}: {
  w: Workspace;
  page: string;
  id?: string;
  q: Record<string, string>;
}) {
  const b = w.business!;
  if (page === "customers") {
    if (id) {
      const c = w.customers.find((c) => c.id === id)!;
      return (
        <>
          <Heading
            title={c.name}
            sub={c.contact || "Customer profile"}
            action={[
              "Create opportunity",
              "/opportunities/new?customer=" + c.id,
            ]}
          />
          <CustomerSummary w={w} id={id} />
          <h2>Customer opportunities</h2>
          <OpportunityList
            w={w}
            items={w.opportunities.filter((o) => o.customer === id)}
          />
        </>
      );
    }
    return (
      <>
        <Heading
          title="Customers"
          sub="Contacts, enquiries and connected sales."
        />
        <Disclosure title="Add customer" expanded={!w.customers.length}>
          <Form action="customer" label="Save customer">
            <Field name="name" label="Customer name" required />
            <Field name="contact" label="Email or phone" />
          </Form>
        </Disclosure>
        <Table
          headers={["Name", "Contact", "Opportunities"]}
          rows={w.customers.map((c) => [
            <Link key={c.id} href={"/customers/" + c.id}>
              {c.name}
            </Link>,
            c.contact || "—",
            w.opportunities.filter((o) => o.customer === c.id).length,
          ])}
        />
      </>
    );
  }
  if (page === "inventory")
    return (
      <>
        <Heading
          title="Products and inventory"
          sub="Catalogue prices and stock available for new orders."
        />
        <Disclosure
          title="Add product or service"
          expanded={!w.products.length}
        >
          <Form action="product" label="Save product">
            <div className="fields">
              <Field name="name" label="Product or service name" required />
              <Field
                name="price"
                label="Unit selling price (₹)"
                type="number"
                required
              />
              <Field
                name="cost"
                label="Estimated unit cost (₹)"
                type="number"
              />
              <Field
                name="stock"
                label="Initial stock (blank for untracked)"
                type="number"
                step="1"
              />
            </div>
          </Form>
        </Disclosure>
        <Table
          headers={["Item", "Price", "Unit cost", "Stock"]}
          rows={w.products.map((p) => [
            p.name,
            money(p.price),
            money(p.cost),
            p.stock ?? "Untracked",
          ])}
        />
        {w.products.some((p) => p.stock != null) && (
          <Disclosure title="Adjust stock">
            <Form action="stock" label="Record adjustment">
              <Pick
                name="product"
                label="Product"
                options={w.products
                  .filter((p) => p.stock != null)
                  .map((p) => [p.id, p.name])}
              />
              <Field
                name="change"
                label="Quantity change (use a negative value for removal)"
                type="number"
                min={-1000000}
                step="1"
                required
              />
            </Form>
          </Disclosure>
        )}
      </>
    );
  if (page === "pipeline")
    return (
      <>
        <Heading
          title="Sales pipeline"
          sub="Follow each enquiry from initial contact to a committed order."
        />
        <div className="pipeline">
          {[
            "Enquiry",
            "Qualified",
            "Proposal",
            "Approved",
            "Ordered",
            "Archived",
          ].map((s) => (
            <section key={s}>
              <h2>
                {s}{" "}
                <small>
                  {w.opportunities.filter((o) => o.stage === s).length}
                </small>
              </h2>
              {w.opportunities
                .filter((o) => o.stage === s)
                .map((o) => (
                  <Link href={"/opportunities/" + o.id} key={o.id}>
                    <b>{o.name}</b>
                    <span>Value {money(o.assessment.revenue)}</span>
                    <span>Contribution {money(o.assessment.contribution)}</span>
                    <small>{o.assessment.classification}</small>
                  </Link>
                ))}
            </section>
          ))}
        </div>
      </>
    );
  if (page === "approvals")
    return (
      <>
        <Heading
          title="Owner approvals"
          sub="Approval reserves the remaining upfront costs and tracked stock. Review current terms before committing."
        />
        {ranked(w).map((o) => (
          <section className="line" key={o.id}>
            <div>
              <Link href={"/opportunities/" + o.id}>{o.name}</Link>
              <p>
                {o.assessment.classification} · Upfront {money(o.upfront)} · Gap{" "}
                {money(o.assessment.gap)}
              </p>
            </div>
            {o.assessment.classification === "Feasible" ? (
              <OpAction o={o} action="approve" label="Approve opportunity" />
            ) : (
              <Link href={"/opportunities/" + o.id}>Review terms</Link>
            )}
          </section>
        ))}
        {!ranked(w).length && <p>There are no open opportunities to review.</p>}
        <h2>Decision history</h2>
        <History
          w={{
            ...w,
            events: w.events.filter((e) =>
              ["approve", "stage", "convert"].includes(e.kind),
            ),
          }}
        />
      </>
    );
  if (page === "inbox")
    return (
      <>
        <Heading
          title="Communication hub"
          sub="Simulated WhatsApp conversations. Messages stay within this workspace."
        />
        <Form action="message" label="Save simulated message">
          <Pick
            name="opportunity"
            label="Opportunity"
            optional
            options={w.opportunities.map((o) => [o.id, o.name])}
          />
          <Pick
            name="mode"
            label="Direction"
            options={["Incoming enquiry", "Outgoing draft"]}
          />
          <Field name="text" label="Message" required />
        </Form>
        <Enquiries w={w} />
        <h2>Conversations and drafts</h2>
        <Table
          headers={["Date", "Type", "Message", "Opportunity"]}
          rows={w.events
            .filter((e) => ["message", "proposal", "followup"].includes(e.kind))
            .map((e) => [
              date(e.created_at),
              e.detail.mode || e.kind,
              <div key={e.id}>
                {e.detail.text}
                {(e.kind === "proposal" ||
                  String(e.detail.mode).startsWith("Meeting ")) && (
                  <p>
                    <a download href={"/api/drafts/" + e.id}>
                      {e.kind === "proposal"
                        ? "Download email draft"
                        : "Download calendar file"}
                    </a>
                  </p>
                )}
              </div>,
              e.opportunity ? (
                <Link key={e.id} href={"/opportunities/" + e.opportunity}>
                  Open
                </Link>
              ) : (
                "Unlinked"
              ),
            ])}
        />
      </>
    );
  if (page === "assistant")
    return (
      <>
        <Heading
          title="Financial companion"
          sub="Ask about ranked opportunities, expenses, invoice balances or the coming week."
        />
        <Assistant provider={process.env.AI_PROVIDER || "deterministic"} />
        <h2>Previous answers</h2>
        <History
          w={{ ...w, events: w.events.filter((e) => e.kind === "assistant") }}
        />
      </>
    );
  if (page === "automations") {
    return (
      <>
        <Heading
          title="Automations"
          sub="Run a workspace review on demand. Checks cover overdue invoices, stockouts and due follow-ups."
        />
        <div className="panel">
          <h2>Owner reminder review</h2>
          <p>Manual execution · Internal notifications only</p>
          <Form action="automation" label="Run review" />
          <Disclosure title="Configure reminder checks">
            <Form action="profile" label="Save reminder settings">
              <Hidden name="name" value={b.name} />
              {[
                ["remindInvoices", "Overdue invoices"],
                ["remindStock", "Out-of-stock products"],
                ["remindFollowups", "Due follow-ups"],
              ].map(([k, label]) => (
                <Pick
                  key={k}
                  name={"profile." + k}
                  label={label}
                  options={["On", "Off"]}
                  value={b.profile[k] || "On"}
                />
              ))}
            </Form>
          </Disclosure>
        </div>
        <h2>Execution history</h2>
        <History
          w={{ ...w, events: w.events.filter((e) => e.kind === "automation") }}
        />
      </>
    );
  }
  if (page === "reports") return <ReportView w={w} q={q} />;
  if (page === "settings")
    return (
      <>
        <Heading
          title="Workspace settings"
          sub="Indian rupees · Asia/Kolkata · English"
        />
        <Form action="profile" label="Save business settings">
          <div className="fields">
            <Field name="name" label="Business name" required value={b.name} />
            <Field name="profile.city" label="City" value={b.profile.city} />
            <Field
              name="opening"
              label="Opening cash (₹)"
              type="number"
              value={rupees(b.opening)}
            />
            <Field
              name="reserve"
              label="Minimum reserve (₹)"
              type="number"
              value={rupees(b.reserve)}
            />
            <Field
              name="commitments"
              label="Other immediate commitments (₹)"
              type="number"
              value={rupees(b.commitments)}
            />
          </div>
        </Form>
        <h2>Integrations</h2>
        <Table
          headers={["Service", "Workspace mode"]}
          rows={[
            ["Supabase", "Authenticated database"],
            ["Financial companion", process.env.AI_PROVIDER || "Deterministic"],
            ["WhatsApp", "Local simulator"],
            ["Email and calendar", "Drafts and internal reminders"],
            ["Payments", "Manual receipt records"],
          ]}
        />
      </>
    );
  const ranking = new Map(ranked(w).map((o, i) => [o.id, i]));
  const items = w.opportunities
    .filter(
      (o) =>
        (!q.term || o.name.toLowerCase().includes(q.term.toLowerCase())) &&
        (!q.stage || o.stage === q.stage) &&
        (!q.feasibility || o.assessment.classification === q.feasibility),
    )
    .sort((a, b) =>
      q.sort === "expected value"
        ? (expectedValue(
            b.assessment.contribution,
            b.probability_bps,
            b.acquisition,
          ) ?? -Infinity) -
          (expectedValue(
            a.assessment.contribution,
            a.probability_bps,
            a.acquisition,
          ) ?? -Infinity)
        : q.sort === "upfront cost"
          ? (a.assessment.upfront ?? Infinity) -
            (b.assessment.upfront ?? Infinity)
          : q.sort === "recent"
            ? b.created_at.localeCompare(a.created_at)
            : q.sort === "contribution"
              ? (b.assessment.contribution ?? -Infinity) -
                (a.assessment.contribution ?? -Infinity)
              : (ranking.get(a.id) ?? Infinity) -
                (ranking.get(b.id) ?? Infinity),
    );
  return (
    <>
      <Heading
        title="Opportunity explorer"
        sub="Compare financial feasibility before you commit cash."
        action={["New opportunity", "/opportunities/new"]}
      />
      <Metrics
        items={[
          ["Open opportunities", String(ranked(w).length)],
          [
            "Immediately feasible",
            String(
              ranked(w).filter(
                (o) => o.assessment.classification === "Feasible",
              ).length,
            ),
          ],
          ["Cash available", money(w.balance?.liquid)],
        ]}
      />
      <form className="filter">
        <Field name="term" label="Search opportunities" value={q.term} />
        <label>
          Stage
          <select name="stage" defaultValue={q.stage}>
            <option value="">All stages</option>
            {[
              "Enquiry",
              "Qualified",
              "Proposal",
              "Approved",
              "Ordered",
              "Archived",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <Pick
          name="sort"
          label="Rank by"
          options={[
            "feasibility",
            "contribution",
            "expected value",
            "upfront cost",
            "recent",
          ]}
          value={q.sort}
        />
        <label>
          Feasibility
          <select name="feasibility" defaultValue={q.feasibility}>
            <option value="">All results</option>
            {[
              "Feasible",
              "Feasible with conditions",
              "Operationally constrained",
              "Financially infeasible",
              "Insufficient information",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button>Apply</button>
      </form>
      <OpportunityList w={w} items={items} />
      <Combined w={w} />
      <Discovery />
      <ImportForm kind="opportunity" />
    </>
  );
}

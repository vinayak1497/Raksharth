import Link from "next/link";
import { expectedValue } from "@/lib/analytics.mjs";
import {
  money,
  rupees,
  date,
  open,
  ranked,
  type Workspace,
  type Opportunity,
} from "@/lib/types";
import { Form, Field, Pick, Hidden } from "./form";
import { Heading, Metrics, Table, Badge, Disclosure } from "./ui";
export function OpForm({
  w,
  o,
  customer,
  place,
}: {
  w: Workspace;
  o?: Opportunity;
  customer?: string;
  place?: string;
}) {
  return (
    <Form
      action={o ? "revise" : "opportunity"}
      label={o ? "Save revised estimate" : "Create and evaluate"}
    >
      {o && <Hidden name="opportunity" value={o.id} />}
      <div className="fields">
        <Field name="name" label="Opportunity name" required value={o?.name} />
        <Pick
          name="customer"
          label="Customer"
          optional
          value={o?.customer || customer}
          options={w.customers.map((c) => [c.id, c.name])}
        />
        <Pick
          name="product"
          label="Product or service"
          optional
          value={o?.product || ""}
          options={w.products.map((p) => [p.id, p.name])}
        />
        <Field
          name="qty"
          label="Quantity"
          type="number"
          step="1"
          min={1}
          value={o?.qty || 1}
          required
        />
        <Field
          name="price"
          label="Unit selling price (₹)"
          type="number"
          value={rupees(o?.price)}
        />
        <Field
          name="discount"
          label="Total discount (₹)"
          type="number"
          value={rupees(o?.discount ?? 0)}
        />
        <Field
          name="cost"
          label="Total direct costs (₹)"
          type="number"
          value={rupees(o?.cost)}
        />
        <Field
          name="upfront"
          label="Costs due before receipts (₹)"
          type="number"
          value={rupees(o?.upfront)}
        />
        <Field
          name="due"
          label="Expected payment date"
          type="date"
          value={o?.due || ""}
        />
        <Field
          name="source"
          label="Opportunity source"
          value={
            o?.source ||
            (place ? "Google Places · " + place.slice(0, 60) : "Manual")
          }
        />
        <Field
          name="payment_terms"
          label="Proposed payment terms"
          value={o?.payment_terms || ""}
        />
        <Field
          name="promised_advance"
          label="Proposed advance (%)"
          type="number"
          value={rupees(o?.promised_advance_bps)}
        />
        <Field
          name="acquisition"
          label="Unconditional acquisition cost (₹)"
          type="number"
          value={rupees(o?.acquisition)}
        />
        <Field
          name="probability"
          label="Documented conversion probability (%)"
          type="number"
          value={rupees(o?.probability_bps)}
        />
        <Field
          name="delivery_date"
          label="Expected delivery date"
          type="date"
          value={o?.delivery_date || ""}
        />
        <Field
          name="notes"
          label="Customer requirements"
          value={o?.notes || ""}
        />
      </div>
      <p className="hint">
        Include materials, direct labour and fulfilment in total costs. Leave
        unknown costs blank.
      </p>
    </Form>
  );
}
export function OpportunityList({
  w,
  items = ranked(w),
}: {
  w: Workspace;
  items?: Opportunity[];
}) {
  return (
    <Table
      headers={[
        "Opportunity",
        "Order value",
        "Contribution",
        "Financial feasibility",
        "Stage",
      ]}
      rows={items.map((o) => [
        <Link key={o.id} href={"/opportunities/" + o.id}>
          {o.name}
        </Link>,
        money(o.assessment.revenue),
        money(o.assessment.contribution),
        <Badge key="b" text={o.assessment.classification} />,
        o.stage,
      ])}
      empty="Create an opportunity to compare its costs with available cash."
    />
  );
}
export function OpAction({
  o,
  action,
  label,
  secondary = false,
}: {
  o: Opportunity;
  action: string;
  label: string;
  secondary?: boolean;
}) {
  return (
    <Form inline action={action} label={label} secondary={secondary}>
      <Hidden name="opportunity" value={o.id} />
    </Form>
  );
}
export function Simulation({ w, o }: { w: Workspace; o?: Opportunity }) {
  const first = o ?? ranked(w)[0];
  return (
    <>
      <p>
        Adjust the amounts below to test payment terms against current available
        cash.
      </p>
      <Form action="simulate" label="Calculate scenario">
        {first && <Hidden name="opportunity" value={first.id} />}
        <div className="fields">
          <Field
            name="qty"
            label="Order quantity"
            type="number"
            min={1}
            step="1"
            value={first?.qty ?? 1}
            required
          />
          <Field
            name="price"
            label="Unit price (₹)"
            type="number"
            value={rupees(first?.price)}
            required
          />
          <Field
            name="cost"
            label="Total direct costs (₹)"
            type="number"
            value={rupees(first?.cost)}
          />
          <Field
            name="upfront"
            label="Upfront costs (₹)"
            type="number"
            value={rupees(first?.upfront)}
          />
          <Field
            name="advance"
            label="Additional advance if received (₹)"
            type="number"
            value="0"
          />
        </div>
      </Form>
    </>
  );
}
export function EntryForm({
  w,
  o,
  kind = "Expense",
}: {
  w: Workspace;
  o?: Opportunity;
  kind?: string;
}) {
  return (
    <Form action="transaction" label="Record transaction">
      <div className="fields">
        <Pick
          name="kind"
          label="Transaction type"
          options={["Expense", "Payment", "Advance", "Refund", "Income"]}
          value={kind}
        />
        {o ? (
          <Hidden name="opportunity" value={o.id} />
        ) : (
          <Pick
            name="opportunity"
            label="Linked opportunity or order"
            optional
            options={w.opportunities.map((o) => [o.id, o.name])}
          />
        )}
        <Field name="occurred_on" label="Date received or paid" type="date" />
        <Field
          name="amount"
          label="Amount (₹)"
          type="number"
          min={0.01}
          required
        />
        <Field
          name="category"
          label="Category"
          placeholder="e.g. Ingredients"
        />
        <Pick
          name="method"
          label="Payment method"
          options={["UPI", "Cash", "Bank transfer", "Card", "Other"]}
        />
      </div>
      <p className="hint">
        Record money that has changed hands. Manual entries are owner-reported.
      </p>
    </Form>
  );
}
export function History({ w, o }: { w: Workspace; o?: Opportunity }) {
  const events = w.events.filter((e) => !o || e.opportunity === o.id);
  return (
    <div className="history">
      {events.slice(0, 60).map((e) => (
        <details key={e.id}>
          <summary>
            {e.kind}
            <small>{date(e.created_at)}</small>
          </summary>
          <dl>
            {Object.entries(e.detail).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {[
                    "amount",
                    "cost",
                    "revenue",
                    "liquid",
                    "upfront",
                    "contribution",
                    "gap",
                  ].includes(k)
                    ? money(v == null ? null : Number(v))
                    : String(v ?? "Unknown")}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
      {!events.length && <p>No activity yet.</p>}
    </div>
  );
}
export function OpportunityDetail({ w, o }: { w: Workspace; o: Opportunity }) {
  const a = o.assessment;
  const order = w.orders.find((r) => r.opportunity === o.id);
  return (
    <>
      <Heading
        title={o.name}
        sub={[
          o.stage,
          o.source,
          w.customers.find((c) => c.id === o.customer)?.name,
        ]
          .filter(Boolean)
          .join(" · ")}
      />
      <Metrics
        items={[
          ["Estimated revenue", money(a.revenue)],
          ["Direct costs", money(o.cost)],
          ["Contribution", money(a.contribution)],
          ["Cash shortfall", money(a.gap)],
        ]}
      />
      {o.notes && <p>{o.notes}</p>}
      <section className="panel">
        <h2>Financial assessment</h2>
        <Badge text={a.classification} />
        <p>
          Remaining upfront costs of {money(a.upfront)} are assessed against{" "}
          {money(a.liquid)} unrestricted cash.{" "}
          {a.gap != null && a.gap > 0
            ? "An additional " +
              money(a.gap) +
              " must be available before production."
            : ""}
        </p>
        {o.probability_bps != null && o.acquisition != null && (
          <p>
            Expected net economic value{" "}
            {money(
              expectedValue(a.contribution, o.probability_bps, o.acquisition),
            )}{" "}
            at {o.probability_bps / 100}% documented conversion probability.
          </p>
        )}
        {o.promised_advance_bps != null && (
          <p>
            Proposed advance {o.promised_advance_bps / 100}%. Only recorded
            receipts increase cash.
          </p>
        )}
        <p>
          Estimated contribution margin{" "}
          {a.margin == null ? "unknown" : a.margin + "%"}. Received to date{" "}
          {money(o.received)}.
        </p>
        <div className="actions">
          <OpAction
            o={o}
            action="evaluate"
            label="Save reassessment"
            secondary
          />
          {open(o) && a.classification === "Feasible" && (
            <OpAction o={o} action="approve" label="Approve opportunity" />
          )}
          {o.stage === "Approved" && (
            <OpAction o={o} action="convert" label="Convert to order" />
          )}
          {order && (
            <Link className="button" href={"/orders/" + order.id}>
              Open order
            </Link>
          )}
        </div>
        <details>
          <summary>Calculation assumptions</summary>
          <p>
            Contribution equals quantity × selling price less discounts and
            direct costs. Cash excludes reserves and unspent commitments. A
            receipt enters cash once. Version {a.version}.
          </p>
        </details>
      </section>
      {open(o) && (
        <>
          <Disclosure title="Simulate revised terms">
            <Simulation w={w} o={o} />
          </Disclosure>
          <Disclosure title="Edit estimate">
            <OpForm w={w} o={o} />
          </Disclosure>
        </>
      )}
      <Disclosure title="Record an advance or expense">
        <EntryForm w={w} o={o} kind="Advance" />
      </Disclosure>
      {o.stage !== "Ordered" && (
        <Disclosure title="Change pipeline stage">
          <Form action="stage" label="Save stage">
            <Hidden name="opportunity" value={o.id} />
            <Pick
              name="stage"
              label="Stage"
              options={["Enquiry", "Qualified", "Proposal", "Archived"]}
              value={o.stage}
            />
          </Form>
        </Disclosure>
      )}
      <Disclosure title="Proposal and follow-up">
        <Form action="proposal" label="Save proposal draft">
          <Hidden name="opportunity" value={o.id} />
          <label>
            Proposal
            <textarea
              name="text"
              required
              defaultValue={`We can provide ${o.qty} unit(s) for ${money(a.revenue)}. Please confirm the delivery and payment terms.`}
            />
          </label>
        </Form>
        <Form action="followup" label="Schedule follow-up">
          <Hidden name="opportunity" value={o.id} />
          <Field name="date" label="Follow-up date" type="date" required />
          <Field name="text" label="Follow-up note" required />
        </Form>
        <Form action="meeting" label="Schedule meeting">
          <Hidden name="opportunity" value={o.id} />
          <Field name="date" label="Meeting date" type="date" required />
          <Field name="time" label="Start time (IST)" type="time" required />
          <Field name="text" label="Meeting agenda" required />
          <small>
            Thirty minutes. Download the calendar file from Communication.
          </small>
        </Form>
      </Disclosure>
      <h2>Assessment and activity history</h2>
      <History w={w} o={o} />
    </>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Menu,
  X,
  ChartNoAxesCombined,
  MoveUpRight,
} from "lucide-react";
import { Brand } from "./brand";

const nav = [
  ["Home", "home"],
  ["Features", "features"],
  ["How it works", "how"],
  ["Solutions", "solutions"],
  ["About", "about"],
];
export function LandingNav() {
  const [active, setActive] = useState("home"),
    [open, setOpen] = useState(false);
  useEffect(() => {
    const targets = nav
      .map(([, id]) => document.getElementById(id)!)
      .sort((a, b) => a.offsetTop - b.offsetTop);
    const read = () =>
      setActive(
        (
          targets
            .filter((el) => el.getBoundingClientRect().top < innerHeight * 0.45)
            .at(-1) ?? targets[0]
        ).id,
      );
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, []);
  return (
    <header className="rk-header">
      <Brand />
      <nav
        id="landing-nav"
        className={open ? "is-open" : ""}
        aria-label="Main navigation"
      >
        {nav.map(([label, id]) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={active === id ? "location" : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </a>
        ))}
      </nav>
      <div>
        <Link href="/login">Log in</Link>
        <Link className="rk-action" href="/register">
          Get started <ArrowUpRight size={15} />
        </Link>
        <button
          className="rk-menu"
          aria-expanded={open}
          aria-controls="landing-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
const inr = (v: number) =>
  "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const orders = [
  { name: "Gift sleeves", sales: 15000, cost: 6000 },
  { name: "Catalogues", sales: 20000, cost: 12000 },
];
export function Review() {
  const [index, select] = useState(0),
    order = orders[index],
    free = 7000 - order.cost;
  return (
    <figure className="rk-review">
      <figcaption>
        <span>
          <ChartNoAxesCombined size={17} /> Raksharth
        </span>
        <span>Illustrative workspace</span>
      </figcaption>
      <div className="rk-reviewbody">
        <div className="rk-reviewtop">
          <h2>Opportunity review</h2>
          <span className="rk-status">
            {free >= 0 ? "Feasible" : "Funding gap"}
          </span>
        </div>
        <div className="rk-chart">
          <div className="rk-chartcopy">
            <small>Estimated contribution</small>
            <strong key={index}>{inr(order.sales - order.cost)}</strong>
            <span>
              {Math.round((1 - order.cost / order.sales) * 100)}% of order value
            </span>
          </div>
          <div
            className="rk-ring"
            style={{
              background: `conic-gradient(var(--accent) 0 ${(1 - order.cost / order.sales) * 100}%, #4a4a48 0)`,
            }}
            aria-hidden="true"
          >
            <MoveUpRight />
          </div>
        </div>
        <div className="rk-ordertabs" aria-label="Compare illustrative orders">
          {orders.map((o, i) => (
            <button
              key={o.name}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              {o.name}
            </button>
          ))}
        </div>
        <dl className="rk-rows">
          {[
            ["Available cash", inr(7000)],
            ["Upfront costs", inr(order.cost)],
            [
              free >= 0 ? "Cash after upfront costs" : "Additional cash needed",
              inr(Math.abs(free)),
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </figure>
  );
}
const stages = [
  [
    "Capture enquiries",
    "Customer enquiry",
    "Gift sleeves",
    "300 printed sleeves",
    "Requested delivery",
    "Friday",
  ],
  [
    "Evaluate costs",
    "Opportunity assessment",
    "Sales estimate",
    "₹15,000",
    "Direct costs",
    "₹6,000",
  ],
  [
    "Check resources",
    "Funding check",
    "Cash available",
    "₹7,000",
    "Upfront costs",
    "₹6,000",
  ],
  [
    "Approve terms",
    "Commercial decision",
    "Contribution",
    "₹9,000",
    "Owner decision",
    "Ready for review",
  ],
  [
    "Manage payments",
    "Invoice & receipts",
    "Invoice total",
    "₹15,000",
    "Partial payment",
    "₹5,000",
  ],
  [
    "Review outcomes",
    "Order performance",
    "Billed contribution",
    "₹9,000",
    "Still receivable",
    "₹10,000",
  ],
];
function Ledger({ data }: { data: string[] }) {
  return (
    <div key={data[0]} className="rk-ledger">
      <small>Illustrative workspace</small>
      <h3>{data[0]}</h3>
      <dl className="rk-rows">
        {Array.from({ length: (data.length - 1) / 2 }, (_, i) => (
          <div key={i}>
            <dt>{data[1 + 2 * i]}</dt>
            <dd>{data[2 + 2 * i]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
export function Workflow() {
  const [i, set] = useState(0),
    ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const read = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect(),
        progress = (innerHeight * 0.65 - r.top) / (r.height * 0.85);
      if (progress >= 0 && progress <= 1)
        set(Math.min(5, Math.floor(progress * 6)));
    };
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, []);
  return (
    <section className="rk-flow" id="how" ref={ref}>
      <div className="rk-wrap rk-section">
        <h2>From enquiry to outcome.</h2>
        <div className="rk-stages">
          {stages.map(([s], n) => (
            <button key={s} aria-pressed={i === n} onClick={() => set(n)}>
              <span>0{n + 1}</span>
              {s}
            </button>
          ))}
        </div>
        <Ledger data={stages[i].slice(1)} />
      </div>
    </section>
  );
}
const modules = [
  [
    [
      "Business dashboard",
      "See what the business can spend today.",
      "Available cash",
      "₹7,000",
      "Immediate commitments",
      "₹0",
    ],
    [
      "Opportunities",
      "Compare the work you could take next.",
      "Gift sleeves · contribution",
      "₹9,000",
      "Catalogues · contribution",
      "₹8,000",
    ],
    [
      "Customers",
      "See orders and balances for each customer.",
      "Customer",
      "Studio North",
      "Amount receivable",
      "₹10,000",
    ],
    [
      "Catalogue",
      "Keep unit prices and stock together.",
      "Printed sleeve",
      "₹50 / unit",
      "Available stock",
      "400 units",
    ],
  ],
  [
    [
      "Orders",
      "Follow approved work through fulfilment.",
      "Order",
      "300 gift sleeves",
      "Stage",
      "In production",
    ],
    [
      "Invoices & payments",
      "Track what has been paid and what is due.",
      "Invoice value",
      "₹15,000",
      "Payment received",
      "₹5,000",
    ],
    [
      "Expenses",
      "Attribute costs to the order that incurred them.",
      "Materials and labour",
      "₹6,000",
      "Linked order",
      "Gift sleeves",
    ],
    [
      "Cash flow",
      "Compare upcoming receipts with your cash position.",
      "Cash today",
      "₹6,000",
      "Expected receipt",
      "₹10,000",
    ],
  ],
  [
    [
      "Profitability reports",
      "Compare billed sales with recorded costs.",
      "Billed sales",
      "₹15,000",
      "Recorded contribution",
      "₹9,000",
    ],
    [
      "Financial companion",
      "Ask which enquiries fit your working capital.",
      "Available cash",
      "₹7,000",
      "Gift sleeve funding gap",
      "₹0",
    ],
    [
      "Communication",
      "Turn a customer message into an opportunity.",
      "Incoming enquiry",
      "300 printed sleeves",
      "Next action",
      "Prepare opportunity draft",
    ],
  ],
];
function ModuleGroup({ group, title }: { group: string[][]; title: string }) {
  const [i, set] = useState(0),
    m = group[i];
  return (
    <article className="rk-productrow">
      <div>
        <h3>{title}</h3>
        <div className="rk-picks">
          {group.map(([k], n) => (
            <button key={k} aria-pressed={i === n} onClick={() => set(n)}>
              {k}
            </button>
          ))}
        </div>
        <p>{m[1]}</p>
      </div>
      <Ledger data={[m[0], ...m.slice(2)]} />
    </article>
  );
}
export function Showcase() {
  return (
    <section className="rk-section rk-wrap" id="features">
      <h2>Explore the product.</h2>
      {modules.map((g, i) => (
        <ModuleGroup
          key={i}
          group={g}
          title={["Plan the work", "Run the order", "Read the outcome"][i]}
        />
      ))}
    </section>
  );
}
const fields = [
  "Available business cash",
  "Minimum cash reserve",
  "Order value",
  "Direct costs",
  "Proposed customer advance",
];
export function Simulator() {
  const [values, set] = useState(["7000", "0", "20000", "12000", "0"]);
  const [cash, reserve, sales, cost, advance] = values.map(v => Math.round(Number(v) * 100)),
    valid =
      values.every(
        (v) =>
          /^\d+(\.\d{0,2})?$/.test(v) &&
          Number.isSafeInteger(Math.round(Number(v) * 100)) &&
          Number(v) >= 0,
      ) &&
      sales > 0 &&
      advance <= sales;
  const gap = Math.max(0, cost + reserve - cash),
    remaining = Math.max(0, gap - advance),
    contribution = sales - cost;
  return (
    <section className="rk-sim" id="simulator">
      <div className="rk-section rk-wrap">
        <h2>Can you fund this order?</h2>
        <p>
          Try your own figures. Assume all direct costs fall due upfront. A
          proposed advance changes this simulation only.
        </p>
        <div className="rk-simgrid">
          <div className="rk-inputs">
            {fields.map((f, n) => (
              <label key={f}>
                {f}
                <span>
                  ₹
                  <input
                    type="number"
                    min="0"
                    step=".01"
                    value={values[n]}
                    onChange={(e) =>
                      set(values.map((v, j) => (j === n ? e.target.value : v)))
                    }
                  />
                </span>
              </label>
            ))}
          </div>
          <div className="rk-result" aria-live="polite">
            {valid ? (
              <>
                <small>Order contribution</small>
                <strong>{inr(contribution / 100)}</strong>
                <dl className="rk-rows">
                  {[
                    [
                      "Contribution margin",
                      ((contribution / sales) * 100).toFixed(1) + "%",
                    ],
                    ["Total advance needed", inr(gap / 100)],
                    ["Remaining funding shortfall", inr(remaining / 100)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <b>
                  {contribution <= 0
                    ? "Financially infeasible"
                    : remaining
                      ? "Funding gap"
                      : advance && gap
                        ? "Feasible if advance is received"
                        : "Feasible"}
                </b>
                <p>
                  {contribution <= 0
                    ? "Review your price or reduce direct costs."
                    : remaining
                      ? "Revise the terms or reduce upfront spending."
                      : gap
                        ? "Collect the agreed advance before committing."
                        : "Check capacity before approving the order."}
                </p>
              </>
            ) : (
              <p>
                Enter all five amounts. Order value must be positive and the
                proposed advance cannot exceed it.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
const sectors = [
  ["Retail businesses", "Price a stock order and check the cash it ties up."],
  ["Manufacturers", "Check material costs before promising a production run."],
  ["Freelancers", "Plan the deposit for your next project."],
  ["Service providers", "Estimate labour before agreeing a fee."],
  ["Wholesalers", "Check the funding gap on a volume order."],
  [
    "Home-based businesses",
    "Compare custom orders against the cash available today.",
  ],
  ["Local shops", "Keep receipts, inventory and supplier spending in view."],
  [
    "Small enterprises",
    "Review estimates against actual results as work is delivered.",
  ],
];
export function Industries() {
  const [i, set] = useState(0),
    studio = [2, 3, 5].includes(i);
  return (
    <section id="solutions" className="rk-section rk-wrap">
      <h2>Built for every business.</h2>
      <div className="rk-industry">
        <figure>
          <Image
            src={studio ? "/editorial/studio.jpg" : "/editorial/shop.jpg"}
            width={1100}
            height={735}
            alt={
              studio
                ? "Writing and planning at a work desk"
                : "Interior of an independent retail shop"
            }
            sizes="(max-width: 760px) 100vw, 52vw"
          />
          <figcaption>
            <strong>{sectors[i][0]}</strong>
            <span>{sectors[i][1]}</span>
          </figcaption>
        </figure>
        <div>
          {sectors.map(([s], n) => (
            <button key={s} aria-pressed={i === n} onClick={() => set(n)}>
              {s}
              {i === n ? <Check size={16} /> : <ArrowRight size={16} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

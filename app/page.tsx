import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Scale,
  Layers3,
  ChartNoAxesCombined,
  BriefcaseBusiness,
  ScanLine,
} from "lucide-react";
import { Brand } from "@/components/brand";
import {
  LandingNav,
  Review,
  Workflow,
  Showcase,
  Simulator,
  Industries,
} from "@/components/landing";
import "./landing.css";

const principles = [
  [
    "Transparent calculations",
    "Trace each estimate back to the price, costs and cash you entered.",
  ],
  [
    "Evidence behind advice",
    "See the workspace figures behind a recommendation.",
  ],
  [
    "Private business records",
    "An authenticated owner can access their own workspace.",
  ],
  ["Owner control", "Choose your pricing, reserves and commercial terms."],
  [
    "Assessment history",
    "Revisit the assumptions captured when you evaluated an order.",
  ],
  [
    "Human approval",
    "Review the decision before committing stock or working capital.",
  ],
];
const questions = [
  [
    "What is Raksharth?",
    "A workspace for evaluating customer enquiries, funding orders and tracking their financial outcome.",
  ],
  [
    "Who can use it?",
    "Independent owners who quote, sell or deliver goods and services and manage their own working capital.",
  ],
  [
    "How does Raksharth evaluate an order?",
    "It compares estimated sales with direct costs, then checks upfront spending against available cash, reserves and commitments. Tracked stock is checked separately.",
  ],
  [
    "Can service businesses use it?",
    "Yes. Catalogue a service, estimate labour and other direct costs, and follow its invoice through to payment.",
  ],
  [
    "Does it automatically make decisions?",
    "The owner reviews the assessment, approves the opportunity and converts it into an order.",
  ],
  [
    "How does the financial companion work?",
    "Ask about your workspace. The companion uses recorded figures to explain cash, profitability and possible next steps.",
  ],
  [
    "How is business data handled?",
    "Sign-in and owner-scoped database access protect business records. The privacy policy describes storage and optional integrations.",
  ],
];
function Start() {
  return (
    <Link className="rk-action" href="/register">
      Get started <ArrowUpRight size={18} />
    </Link>
  );
}
export default function Landing() {
  return (
    <div className="rk-site">
      <LandingNav />
      <main>
        <section id="home" className="rk-hero rk-wrap">
          <div className="rk-copy">
            <span className="rk-kicker">
              <i /> Financial workspace for business owners
            </span>
            <h1>
              Every order
              <br />
              counts<span>.</span>
            </h1>
            <p className="rk-deck">Make every order worth it.</p>
            <p>
              Know what you can afford and what you’ll earn before you say yes
              to the next order.
            </p>
            <div className="rk-actions">
              <Start />
              <a href="#features">
                Explore product <ArrowRight size={16} />
              </a>
            </div>
          </div>
          <Review />
        </section>
        <div className="rk-strip">
          {[
            [Scale, "Financial decision-making"],
            [Layers3, "Opportunity management"],
            [ChartNoAxesCombined, "Cash flow planning"],
            [BriefcaseBusiness, "Business operations"],
            [ScanLine, "Financial intelligence"],
          ].map(([Icon, name]) => {
            const I = Icon as typeof Scale;
            return (
              <span key={String(name)}>
                <I size={17} />
                {String(name)}
              </span>
            );
          })}
        </div>
        <section className="rk-section rk-wrap rk-split">
          <div>
            <h2>More revenue doesn’t always mean more profit.</h2>
            <p>
              With ₹7,000 available, the smaller print run can start today. It
              also leaves more after direct costs.
            </p>
          </div>
          <div className="rk-compare">
            <table>
              <caption>
                Illustrative print orders · all costs due upfront
              </caption>
              <thead>
                <tr>
                  <th>Estimate</th>
                  <th>Catalogues</th>
                  <th>Gift sleeves</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Sales", "₹20,000", "₹15,000"],
                  ["Direct costs", "₹12,000", "₹6,000"],
                  ["Contribution", "₹8,000", "₹9,000"],
                  ["Funding gap", "₹5,000", "₹0"],
                ].map((row) => (
                  <tr key={row[0]}>
                    {row.map((v, i) =>
                      i ? (
                        <td key={i}>{v}</td>
                      ) : (
                        <th scope="row" key={i}>
                          {v}
                        </th>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <Workflow />
        <Showcase />
        <Simulator />
        <Industries />
        <section className="rk-connected">
          <div className="rk-wrap">
            <h2>One connected workspace.</h2>
            <p>
              Follow the same customer commitment from first contact to final
              figures.
            </p>
            <ol>
              {[
                "Enquiries",
                "Assessment",
                "Approval",
                "Orders",
                "Invoices",
                "Payments",
                "Financial reports",
              ].map((s, i) => (
                <li key={s}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="rk-section rk-wrap rk-split" id="about">
          <div>
            <h2>
              Your figures.
              <br />
              Your decision.
            </h2>
            <p>
              Raksharth shows the trade-offs. You choose which work to take.
            </p>
          </div>
          <dl className="rk-principles">
            {principles.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rk-faq rk-section rk-wrap rk-split">
          <h2>Questions, answered.</h2>
          <div>
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="rk-close">
          <div className="rk-wrap">
            <h2>Good business starts with better decisions.</h2>
            <p>Start with one enquiry and see what the numbers say.</p>
            <Start />
          </div>
        </section>
      </main>
      <footer className="rk-footer">
        <div className="rk-wrap">
          <div>
            <Brand />
            <p>Financial decisions for independent businesses.</p>
          </div>
          {[
            [
              "Product",
              ["Features", "#features"],
              ["How it works", "#how"],
              ["Try the simulator", "#simulator"],
            ],
            [
              "Solutions",
              ["Business types", "#solutions"],
              ["About Raksharth", "#about"],
            ],
            [
              "Account & legal",
              ["Log in", "/login"],
              ["Register", "/register"],
              ["Privacy policy", "/privacy"],
              ["Terms and conditions", "/terms"],
            ],
          ].map(([title, ...items]) => (
            <div key={String(title)}>
              <strong>{title}</strong>
              {items.map(([label, url]) => (
                <Link key={label} href={url}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
          <small>© {new Date().getFullYear()} Raksharth</small>
        </div>
      </footer>
    </div>
  );
}

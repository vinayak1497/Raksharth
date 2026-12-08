export type Assessment = {
  version: string;
  includes_loss?: boolean;
  revenue: number | null;
  cost: number | null;
  upfront: number | null;
  liquid: number | null;
  contribution: number | null;
  margin: number | null;
  gap: number | null;
  classification: string;
};
export type Business = {
  id: string;
  name: string;
  profile: Record<string, string>;
  opening: number | null;
  reserve: number | null;
  commitments: number | null;
  demo: boolean;
  ready: boolean;
};
export type Product = {
  id: string;
  name: string;
  price: number;
  cost: number | null;
  stock: number | null;
};
export type Customer = { id: string; name: string; contact: string | null };
export type Opportunity = {
  id: string;
  name: string;
  customer: string | null;
  product: string | null;
  qty: number;
  price: number | null;
  discount: number;
  payment_terms: string | null;
  delivery_date: string | null;
  acquisition: number | null;
  probability_bps: number | null;
  promised_advance_bps: number | null;
  cost: number | null;
  upfront: number | null;
  received: number;
  spent: number;
  stage: string;
  notes: string | null;
  source: string;
  due: string | null;
  assessment: Assessment;
  created_at: string;
};
export type Order = {
  id: string;
  opportunity: string;
  status: string;
  created_at: string;
};
export type Invoice = {
  created_at: string;
  id: string;
  order_id: string;
  number: number;
  amount: number;
  due: string;
};
export type Entry = {
  id: string;
  opportunity: string | null;
  kind: string;
  amount: number;
  category: string;
  method: string;
  occurred_on: string;
  created_at: string;
};
export type Activity = {
  id: string;
  opportunity: string | null;
  kind: string;
  detail: Record<string, string | number | null>;
  created_at: string;
};
export type Workspace = {
  receipts?: string[];
  business: Business | null;
  balance: {
    cash: number | null;
    liquid: number | null;
    reserved: number | null;
    committed: number | null;
  } | null;
  customers: Customer[];
  products: Product[];
  opportunities: Opportunity[];
  orders: Order[];
  invoices: Invoice[];
  transactions: Entry[];
  events: Activity[];
};
export const money = (n: number | null | undefined) =>
  n == null
    ? "Unknown"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: n % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      }).format(n / 100);
export const date = (s: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(s));
export const rupees = (n: number | null | undefined) =>
  n == null ? "" : String(n / 100);
export const open = (o: Opportunity) =>
  ["Enquiry", "Qualified", "Proposal"].includes(o.stage);
const classes = [
  "Feasible",
  "Feasible with conditions",
  "Operationally constrained",
  "Financially infeasible",
  "Insufficient information",
];
export const ranked = (w: Workspace) =>
  w.opportunities
    .filter(open)
    .sort(
      (a, b) =>
        classes.indexOf(a.assessment.classification) -
          classes.indexOf(b.assessment.classification) ||
        (b.assessment.contribution ?? -Infinity) -
          (a.assessment.contribution ?? -Infinity),
    );
export function totals(w: Workspace) {
  const billed = w.invoices.reduce((s, i) => s + i.amount, 0);
  const income = w.transactions
    .filter((t) => t.kind === "Income")
    .reduce((s, t) => s + t.amount, 0);
  const expenses = w.transactions
    .filter((t) => t.kind === "Expense")
    .reduce((s, t) => s + t.amount, 0);
  const unpaid = w.invoices.reduce(
    (sum, i) =>
      sum +
      i.amount -
      (w.opportunities.find(
        (o) => o.id === w.orders.find((r) => r.id === i.order_id)?.opportunity,
      )?.received ?? 0),
    0,
  );
  return { billed, income, expenses, unpaid };
}

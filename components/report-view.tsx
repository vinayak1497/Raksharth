import { type Workspace } from "@/lib/types";
import { report, reportNames, type ReportKind } from "@/lib/reports";
import { Heading, Table } from "./ui";
import { Field, Pick } from "./form";
import { PrintButton } from "./printer";
export function ReportView({
  w,
  q,
}: {
  w: Workspace;
  q: Record<string, string>;
}) {
  const kind = Object.hasOwn(reportNames, q.kind)
    ? (q.kind as ReportKind)
    : "sales";
  const data = report(w, kind, q.from, q.to);
  const query = new URLSearchParams({
    kind,
    from: q.from || "",
    to: q.to || "",
  });
  return (
    <>
      <Heading
        title="Reports"
        sub="Generate a printable report or download its records in CSV format."
      />
      <form className="filter noprint">
        <Pick
          label="Report"
          name="kind"
          value={kind}
          options={Object.entries(reportNames)}
        />
        <Field name="from" label="From" type="date" value={q.from} />
        <Field name="to" label="To" type="date" value={q.to} />
        <button>Generate report</button>
      </form>
      <h2>{reportNames[kind]}</h2>
      <p>
        {kind === "inventory"
          ? "Current stock levels at report time."
          : kind === "invoices"
            ? "Selected invoice due dates, with current unpaid balances."
            : kind === "orders"
              ? "Orders created in the selected period, with current recorded outcomes."
              : kind === "forecast"
                ? "Projected receipts assume payment on the due date."
                : "Amounts in INR for the selected period."}
      </p>
      <Table headers={data.headers} rows={data.rows} />
      <div className="actions noprint">
        <a download className="button secondary" href={"/api/export?" + query}>
          Download CSV
        </a>
        <PrintButton />
      </div>
    </>
  );
}

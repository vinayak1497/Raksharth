import Link from "next/link";
import type { ReactNode } from "react";
export function Heading({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: [string, string];
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <Link className="button" href={action[1]}>
          {action[0]}
        </Link>
      )}
    </div>
  );
}
export function Metrics({ items }: { items: [string, string][] }) {
  return (
    <dl className="metrics">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Table({
  headers,
  rows,
  empty = "No records yet.",
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="empty">{empty}</p>}
    </div>
  );
}
export function Badge({ text }: { text: string }) {
  return (
    <span
      className={
        "badge " +
        (text === "Feasible"
          ? "good"
          : text.includes("condition") || text.includes("infeasible")
            ? "warn"
            : "")
      }
    >
      {text}
    </span>
  );
}
export function Disclosure({
  title,
  children,
  expanded = false,
}: {
  title: string;
  children: ReactNode;
  expanded?: boolean;
}) {
  return (
    <details open={expanded || undefined} className="disclosure">
      <summary>{title}</summary>
      {children}
    </details>
  );
}

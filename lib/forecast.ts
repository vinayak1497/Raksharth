import { forecast } from "./analytics.mjs";
import type { Workspace } from "./types";
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function projection(w: Workspace, days: number) {
  const start = today();
  const flows = w.invoices.flatMap((i) => {
    const o = w.opportunities.find(
      (o) => o.id === w.orders.find((r) => r.id === i.order_id)?.opportunity,
    );
    return [{ date: i.due, amount: i.amount - (o?.received ?? 0) }];
  });
  if (w.balance?.committed != null)
    flows.push({ date: start, amount: -w.balance.committed });
  return forecast(
    w.balance?.committed == null ? null : (w.balance?.cash ?? null),
    flows,
    start,
    days,
  ) as { day: string; balance: number | null; delta: number }[];
}

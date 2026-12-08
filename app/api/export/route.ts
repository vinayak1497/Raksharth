import { context } from "@/lib/server";
import { csv } from "@/lib/analytics.mjs";
import { report, reportNames, type ReportKind } from "@/lib/reports";
export async function GET(req: Request) {
  const { w } = await context();
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind") || "";
  if (!Object.hasOwn(reportNames, kind))
    return new Response("Unknown report", { status: 400 });
  const data = report(
    w,
    kind as ReportKind,
    q.get("from") || undefined,
    q.get("to") || undefined,
  );
  const rows = [data.headers, ...data.rows];
  return new Response("\uFEFF" + csv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition":
        'attachment; filename="raksharth-' + kind + '.csv"',
      "cache-control": "private, no-store",
    },
  });
}

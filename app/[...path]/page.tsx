import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { context, client } from "@/lib/server";
import { Auth } from "@/components/auth";
import { Brand } from "@/components/brand";
import { Shell } from "@/components/shell";
import { Onboarding } from "@/components/onboarding";
import { Finance, Dashboard, OrderPage } from "@/components/finance";
import { OpForm, OpportunityDetail } from "@/components/opportunities";
import { Operations } from "@/components/operations";
import { Heading } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { path } = await params;
  const [area, id] = path;
  const q = await searchParams;
  if (path.length === 1 && ["privacy", "terms"].includes(area))
    return (
      <main className="narrow">
        <Brand />
        <h1>{area === "privacy" ? "Privacy" : "Terms of use"}</h1>
        {area === "privacy" ? (
          <>
            <p>
              Your account and business records are stored in Supabase. Access
              is scoped to the signed-in owner. The application records
              financial decisions and activity so you can review them later.
            </p>
            <p>
              The financial companion can optionally send your question to a
              configured model provider. Manual communication drafts stay in the
              workspace.
            </p>
          </>
        ) : (
          <>
            <p>
              Raksharth helps business owners assess opportunities and record
              business activity. Projections depend on the estimates, costs and
              payment dates you enter.
            </p>
            <p>
              Review financial assessments before approving an order. Manual
              receipts reflect your own records. You remain responsible for
              business decisions, statutory accounts and tax reporting.
            </p>
          </>
        )}
        <Link href="/">Home</Link>
      </main>
    );
  if (
    path.length === 1 &&
    ["login", "register", "forgot-password", "reset-password"].includes(area)
  ) {
    if (
      area === "reset-password" &&
      !(await (await client()).auth.getUser()).data.user
    )
      redirect("/forgot-password");
    return <Auth mode={area} expired={q.expired === "1"} />;
  }
  if (
    ![
      "onboarding",
      "dashboard",
      "opportunities",
      "pipeline",
      "finance",
      "orders",
      "inventory",
      "customers",
      "inbox",
      "assistant",
      "approvals",
      "automations",
      "reports",
      "settings",
    ].includes(area) ||
    path.length > 2
  )
    notFound();
  const { w, user, db } = await context();
  if (!w.business?.ready) {
    if (area !== "onboarding") redirect("/onboarding");
    return <Onboarding b={w.business} />;
  }
  if (area === "onboarding") redirect("/dashboard");
  if (id && !["opportunities", "finance", "customers", "orders"].includes(area))
    notFound();
  let body;
  if (area === "dashboard") body = <Dashboard w={w} q={q} />;
  else if (area === "finance") {
    if (
      id &&
      ![
        "transactions",
        "cash-flow",
        "profitability",
        "simulator",
        "invoices",
      ].includes(id)
    )
      notFound();
    if (id === "transactions") {
      const { data, error } = await db.rpc("rk_receipt_ids");
      if (error) throw Error("Receipt list unavailable");
      w.receipts = data || [];
    }
    body = <Finance w={w} page={id || "overview"} q={q} />;
  } else if (area === "orders") {
    if (id && id !== "new" && !w.orders.some((r) => r.id === id)) notFound();
    body = <OrderPage w={w} id={id} />;
  } else if (area === "opportunities" && id === "new")
    body = (
      <>
        <Heading
          title="New opportunity"
          sub="Estimate costs and timing before accepting the work."
        />
        <section className="panel">
          <OpForm w={w} customer={q.customer} place={q.place} />
        </section>
      </>
    );
  else if (area === "opportunities" && id) {
    const o = w.opportunities.find((o) => o.id === id);
    if (!o) notFound();
    body = <OpportunityDetail w={w} o={o} />;
  } else {
    if (area === "customers" && id && !w.customers.some((c) => c.id === id))
      notFound();
    body = <Operations w={w} page={area} id={id} q={q} />;
  }
  return (
    <Shell w={w} path={"/" + path.join("/")} email={user.email || "Owner"}>
      {body}
    </Shell>
  );
}

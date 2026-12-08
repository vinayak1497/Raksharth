"use server";
import { client } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parse } from "csv-parse/sync";
import { createHash } from "node:crypto";
import type { Assessment } from "@/lib/types";
type Reply = {
  error?: string;
  message?: string;
  to?: string;
  assessment?: Assessment;
};
export async function submit(
  action: string,
  data: FormData,
  token: string,
): Promise<Reply> {
  const p = Object.fromEntries(
    [...data].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  const db = await client();
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (
    [
      "login",
      "register",
      "forgot-password",
      "reset-password",
      "logout",
    ].includes(action)
  ) {
    if (action === "logout") {
      const r = await db.auth.signOut();
      return r.error
        ? { error: "Could not sign out. Try again." }
        : { to: "/login" };
    }
    if (action !== "reset-password" && !z.email().safeParse(p.email).success)
      return { error: "Enter a valid email address." };
    if (
      ["register", "reset-password"].includes(action) &&
      (p.password || "").length < 8
    )
      return { error: "Use at least eight characters for the password." };
    if (action === "register") {
      const { data, error } = await db.auth.signUp({
        email: p.email,
        password: p.password,
        options: { emailRedirectTo: origin + "/auth/callback" },
      });
      return error
        ? { error: error.message }
        : data.session
          ? { to: "/onboarding" }
          : {
              message:
                "Check your email for the verification link, then return to your workspace.",
            };
    }
    if (action === "login") {
      const { error } = await db.auth.signInWithPassword({
        email: p.email,
        password: p.password,
      });
      return error ? { error: error.message } : { to: "/dashboard" };
    }
    if (action === "forgot-password") {
      const { error } = await db.auth.resetPasswordForEmail(p.email, {
        redirectTo: origin + "/auth/callback?flow=reset",
      });
      return error
        ? { error: error.message }
        : {
            message:
              "If an account matches this address, a recovery link will arrive by email.",
          };
    }
    const { error } = await db.auth.updateUser({ password: p.password });
    return error ? { error: error.message } : { to: "/dashboard" };
  }
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { to: "/login" };

  if (action === "convertEnquiry") {
    const { data: id, error } = await db.rpc("rk_convert_enquiry", {
      message_id: p.message,
      title: p.name,
      quantity: Number(p.qty),
      token,
    });
    if (error) return { error: friendly(error) };
    revalidatePath("/", "layout");
    return { to: "/opportunities/" + id };
  }
  if (action === "combined") {
    const ids = data.getAll("selection");
    const { data: result, error } = await db.rpc("rk_combined", {
      opportunities: ids,
    });
    return error ? { error: friendly(error) } : { assessment: result };
  }
  if (action === "import") {
    if (
      !["opportunity", "transaction"].includes(p.kind) ||
      !p.csv ||
      p.csv.length > 80000
    )
      return { error: "Choose a supported CSV of up to 50 rows." };
    let rows: Record<string, string>[];
    try {
      const required =
        p.kind === "opportunity"
          ? ["name", "qty", "price"]
          : ["kind", "amount"];
      const allowed =
        p.kind === "opportunity"
          ? [
              ...required,
              "cost",
              "upfront",
              "customer",
              "product",
              "due",
              "notes",
              "discount",
              "source",
            ]
          : [...required, "category", "method", "occurred_on", "opportunity"];
      rows = parse(p.csv, {
        bom: true,
        columns: (keys: string[]) => {
          if (
            new Set(keys).size !== keys.length ||
            !required.every((k) => keys.includes(k)) ||
            keys.some((k) => !allowed.includes(k))
          )
            throw Error("Invalid headings");
          return keys;
        },
        trim: true,
        skip_empty_lines: true,
        max_record_size: 8000,
      });
    } catch {
      return {
        error:
          "Check column headings, quotes and the number of values in each row.",
      };
    }
    const hash = createHash("sha256")
      .update(JSON.stringify([p.kind, rows]))
      .digest("hex");
    const batch = [
      hash.slice(0, 8),
      hash.slice(8, 12),
      hash.slice(12, 16),
      hash.slice(16, 20),
      hash.slice(20, 32),
    ].join("-");
    const { error } = await db.rpc("rk_import", {
      action: p.kind,
      records: rows,
      token: batch,
    });
    if (error) return { error: friendly(error) };
    revalidatePath("/", "layout");
    return {
      message:
        rows.length +
        " rows processed. An identical file is applied only once.",
    };
  }
  if (action === "automation") {
    const { data: state, error: loadError } = await db.rpc("rk_workspace");
    if (loadError) return { error: "Unable to load current reminders." };
    const w = state as import("@/lib/types").Workspace;
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    const alerts = [
      ...w.invoices
        .filter(
          (i) =>
            w.business?.profile.remindInvoices !== "Off" &&
            i.due < day &&
            i.amount >
              (w.opportunities.find(
                (o) =>
                  o.id ===
                  w.orders.find((r) => r.id === i.order_id)?.opportunity,
              )?.received ?? 0),
        )
        .map((i) => "Overdue invoice " + i.number),
      ...w.products
        .filter(
          (p) => w.business?.profile.remindStock !== "Off" && p.stock === 0,
        )
        .map((p) => "Out of stock: " + p.name),
      ...w.events
        .filter(
          (e) =>
            w.business?.profile.remindFollowups !== "Off" &&
            e.kind === "followup" &&
            String(e.detail.date) <= day,
        )
        .map((e) => "Follow-up due: " + e.detail.text),
    ];
    p.text = alerts.join("\n") || "No reminders due.";
    p.mode = "Manual reminder review";
  }
  if (
    action === "profile" &&
    p["profile.product_name"]?.trim() &&
    !p["profile.product_price"]
  )
    return {
      error:
        "Enter a selling price for the catalogue item, or leave its name blank to skip.",
    };
  if (action === "simulate") {
    const { data, error } = await db.rpc("rk_simulate", {
      price_rupees: p.price,
      quantity: Number(p.qty),
      cost_rupees: p.cost,
      upfront_rupees: p.upfront,
      advance_rupees: p.advance,
      opportunity_id: p.opportunity || null,
    });
    return error ? { error: friendly(error) } : { assessment: data };
  }
  if (action === "meeting") {
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
    )
      return { error: "Choose a meeting date and time." };
    action = "followup";
    p.mode = "Meeting " + p.time + " IST";
  }
  const payload: Record<string, unknown> = { ...p };
  if (action === "profile" || action === "onboard") {
    const profile: Record<string, string> = {};
    for (const k of Object.keys(p)) {
      if (k.startsWith("profile.")) {
        profile[k.slice(8)] = p[k];
        delete payload[k];
      }
    }
    payload.profile = profile;
  }
  const { data: id, error } = await db.rpc("rk_save", {
    action,
    payload,
    token,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/", "layout");
  const to: Record<string, string> = {
    onboard: "/dashboard",
    demo: "/dashboard",
    opportunity: "/opportunities/" + id,
    convert: "/orders/" + id,
    customer: "/customers/" + id,
  };
  return to[action] ? { to: to[action] } : { message: "Saved." };
}
function friendly(e: { code: string; message: string }) {
  return e.code === "P0001"
    ? e.message
    : e.code === "23505"
      ? "This record already exists."
      : e.code === "23503"
        ? "Choose a record in this workspace."
        : "Check the fields and try again.";
}

import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
const env = parseEnv(await readFile("Secret/.env", "utf8"));
const publicKey =
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SECRET_KEY || env.SUPABASE_Service_Role_Key,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const url = process.env.TEST_APP_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  headless: true,
});
const page = await browser.newPage();
page.setDefaultTimeout(18000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.name + ": " + e.message));
page.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("Failed to load resource"))
    errors.push(m.text().slice(0, 180));
});
const go = (p) => page.goto(url + p, { waitUntil: "domcontentloaded" });
const text = (s) => page.getByText(s, { exact: true }).first().waitFor();
const field = (label, value) =>
  page.getByLabel(label, { exact: true }).fill(value);
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const heading = (name) =>
  page.getByRole("heading", { name, exact: true }).first().waitFor();
const email = "raksharth.qa." + randomUUID().slice(0, 8) + "@example.org",
  password = randomBytes(22).toString("hex");
const secondEmail = "raksharth.qa." + randomUUID().slice(0, 8) + "@example.org";
async function fixture(email) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { purpose: "isolated Raksharth acceptance fixture" },
  });
  if (error) throw Error("Fixture creation: " + error.code);
  return data.user.id;
}
try {
  await go("/dashboard");
  await heading("Welcome back");
  console.log("PASS anonymous dashboard protection");
  await go("/register");
  await field("Email address", email);
  await field("Password", password);
  await click("Create account");
  await Promise.race([
    page.getByRole("status").filter({ hasText: "Check your email" }).waitFor(),
    page.locator("form [role=alert]").waitFor(),
    page.waitForURL("**/onboarding"),
  ]);
  if (!page.url().endsWith("/onboarding")) {
    const { data } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const created = data.users.find((u) => u.email === email);
    if (created) {
      const confirm = await admin.auth.admin.updateUserById(created.id, {
        email_confirm: true,
      });
      assert.ifError(confirm.error);
      console.log(
        "PASS registration; test mailbox confirmation emulated using fixture administration",
      );
    } else {
      const reason = await page.locator("form [role=alert]").textContent();
      console.log("PUBLIC SIGNUP BLOCKED:", reason);
      await fixture(email);
    }
    await go("/login");
    await field("Email address", email);
    await field("Password", password);
    await click("Log in");
  }
  await heading("Business identity");
  await field("Business name", "Ananya's Home Bakery · QA");
  await click("Save and continue");
  await heading("Products and services");
  await click("Save and continue");
  await heading("Financial profile");
  await field("Opening business cash (₹)", "7000");
  await field("Minimum reserve (₹)", "0");
  await field("Existing immediate commitments (₹)", "0");
  await click("Save and continue");
  await heading("Operations");
  await click("Save and continue");
  await heading("Business goals");
  await click("Save and continue");
  await heading("Integrations");
  await click("Open dashboard");
  await heading("Business overview");
  console.log("PASS persistent six-step onboarding");
  await go("/customers");
  await field("Customer name", "Bakery buyer");
  await click("Save customer");
  await heading("Bakery buyer");
  await go("/inventory");
  await field("Product or service name", "Cake batch");
  await field("Unit selling price (₹)", "15000");
  await field("Estimated unit cost (₹)", "6000");
  await field("Initial stock (blank for untracked)", "3");
  await click("Save product");
  await text("Cake batch");
  let a, b;
  for (const [code, price, cost] of [
    ["A", "20000", "12000"],
    ["B", "15000", "6000"],
    ["C", "10000", "4000"],
  ]) {
    await go("/opportunities/new");
    await field("Opportunity name", "Order " + code);
    await page
      .getByLabel("Customer", { exact: true })
      .selectOption({ label: "Bakery buyer" });
    await page
      .getByLabel("Product or service", { exact: true })
      .selectOption({ label: "Cake batch" });
    await field("Unit selling price (₹)", price);
    await field("Total direct costs (₹)", cost);
    await field("Costs due before receipts (₹)", cost);
    await click("Create and evaluate");
    await heading("Order " + code);
    if (code === "A") a = new URL(page.url()).pathname;
    if (code === "B") b = new URL(page.url()).pathname;
  }
  await go("/opportunities");
  assert.equal(
    await page.locator("tbody tr:first-child td:first-child").innerText(),
    "Order B",
  );
  await go(a);
  await page.getByText("Simulate revised terms", { exact: true }).click();
  await field("Additional advance if received (₹)", "6000");
  await click("Calculate scenario");
  await page.getByRole("status").filter({ hasText: "Feasible" }).waitFor();
  await go(b);
  await click("Approve opportunity");
  await click("Convert to order");
  await heading("Create invoice");
  await click("Generate invoice");
  await heading("Invoice INV-0001");
  await field("Amount (₹)", "5000");
  await click("Record transaction");
  await text("₹5,000");
  await page.getByLabel("Transaction type").selectOption("Expense");
  await field("Amount (₹)", "6000");
  await click("Record transaction");
  await text("₹6,000");
  await click("Mark fulfilled");
  await text("Order · Fulfilled");
  await go("/finance");
  await text("₹6,000");
  await text("₹10,000");
  await text("₹15,000");
  await go("/finance/profitability");
  await text("₹9,000");
  console.log(
    "PASS three estimates, scenario, approval, conversion, invoice, partial payment, cost, fulfillment and metrics",
  );
  await go(b);
  await page
    .locator(".history summary")
    .filter({ hasText: /^approve/ })
    .first()
    .waitFor();
  await page.getByLabel("Account menu").click();
  await click("Sign out");
  await heading("Welcome back");
  await field("Email address", email);
  await field("Password", password);
  await click("Log in");
  await heading("Business overview");
  await go(b);
  await heading("Order B");
  await fixture(secondEmail);
  const other = createClient(env.NEXT_PUBLIC_SUPABASE_URL, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  assert.ifError(
    (await other.auth.signInWithPassword({ email: secondEmail, password }))
      .error,
  );
  assert.ifError(
    (
      await other.rpc("rk_command", {
        action: "onboard",
        payload: { name: "Isolated QA tenant" },
        token: randomUUID(),
      })
    ).error,
  );
  const id = b.split("/").pop();
  const otherRows = await other
    .from("rk_opportunities")
    .select("id")
    .eq("id", id);
  assert.ifError(otherRows.error);
  assert.deepEqual(otherRows.data, []);
  assert.ok(
    (
      await other.rpc("rk_command", {
        action: "invoice",
        payload: { opportunity: id },
        token: randomUUID(),
      })
    ).error,
  );
  await page.getByLabel("Account menu").click();
  await click("Sign out");
  await heading("Welcome back");
  await field("Email address", secondEmail);
  await field("Password", password);
  await click("Log in");
  await heading("Business overview");
  await go(b);
  await page.getByText("404", { exact: true }).waitFor();
  console.log("PASS re-login and URL, RPC and table tenant isolation");
  await page.setViewportSize({ width: 390, height: 844 });
  await go("/dashboard");
  await page.getByLabel("Open navigation").click();
  await page.getByRole("link", { name: "Opportunities", exact: true }).click();
  await heading("Opportunity explorer");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  console.log("PASS mobile navigation and viewport");
  for (const path of [
    "/pipeline",
    "/orders/new",
    "/finance/cash-flow",
    "/finance/invoices",
    "/finance/simulator",
    "/inbox",
    "/assistant",
    "/reports",
    "/settings",
    "/approvals",
    "/automations",
  ]) {
    await go(path);
    await page.locator("main h1").waitFor();
    assert.ok(
      !(await page.getByText("Workspace unavailable", { exact: true }).count()),
    );
  }
  assert.deepEqual(errors, []);
  console.log("PASS module routes and browser error check");
  await mkdir(".local", { recursive: true });
  await writeFile(
    ".local/acceptance.json",
    JSON.stringify(
      {
        email,
        password,
        secondEmail,
        purpose: "Isolated synthetic QA accounts",
      },
      null,
      2,
    ),
  );
  console.log("Acceptance accounts recorded in ignored .local directory.");
} finally {
  await browser.close();
}

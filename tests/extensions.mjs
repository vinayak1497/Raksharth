import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
const env = parseEnv(await readFile("Secret/.env", "utf8"));
const accounts = JSON.parse(await readFile(".local/acceptance.json", "utf8"));
const url = process.env.TEST_APP_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.setDefaultTimeout(20000);
const key =
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function session(email) {
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.signInWithPassword({
    email,
    password: accounts.password,
  });
  assert.ifError(error);
  return { db, id: data.user.id };
}
try {
  const owner = await session(accounts.email);
  const other = await session(accounts.secondEmail);
  const { data: tx, error } = await owner.db.rpc("rk_save", {
    action: "transaction",
    payload: { kind: "Expense", amount: "0.01", category: "Receipt QA" },
    token: randomUUID(),
  });
  assert.ifError(error);
  await page.goto(url + "/login");
  await page.getByLabel("Email address").fill(accounts.email);
  await page.getByLabel("Password", { exact: true }).fill(accounts.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByRole("heading", { name: "Business overview" }).waitFor();
  await page.goto(url + "/finance/transactions");
  const row = page.getByRole("row").filter({ hasText: "Receipt QA" }).first();
  await row.locator("summary").click();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1nUAAAAASUVORK5CYII=",
    "base64",
  );
  await row
    .locator("input[type=file]")
    .setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: png });
  await row.getByRole("button", { name: "Attach image" }).click();
  await row.getByText("Receipt attached.").waitFor();
  const response = await page.request.get(url + "/api/receipts/" + tx);
  assert.equal(response.status(), 200);
  assert.ok((await response.body()).equals(png));
  const denied = await other.db.storage
    .from("rk-receipts")
    .download(owner.id + "/" + tx + "/receipt.png");
  assert.ok(denied.error);
  console.log(
    "PASS private receipt upload, download and cross-owner storage isolation",
  );
  await page.goto(url + "/inbox");
  await page
    .getByLabel("Direction", { exact: true })
    .selectOption("Incoming enquiry");
  const title = "Enquiry " + randomUUID().slice(0, 7);
  await page.getByLabel("Message", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Save simulated message" }).click();
  const msg = page
    .locator("section.panel")
    .filter({ has: page.getByText(title, { exact: true }) })
    .first();
  await msg.locator("summary").click();
  await msg.getByLabel("Opportunity title").fill(title);
  await msg.getByLabel("Requested quantity").fill("12");
  await msg.getByRole("button", { name: "Create opportunity draft" }).click();
  await page.getByRole("heading", { name: title }).waitFor();
  await page
    .getByText("Insufficient information", { exact: true })
    .first()
    .waitFor();
  console.log("PASS simulated incoming message to unpriced opportunity");
  for (const kind of [
    "transactions",
    "opportunities",
    "sales",
    "orders",
    "invoices",
    "inventory",
    "recommendations",
    "forecast",
  ]) {
    const r = await page.request.get(url + "/api/export?kind=" + kind);
    assert.equal(r.status(), 200);
    assert.match(r.headers()["content-type"], /text\/csv/);
  }
  await page.goto(url + "/reports?kind=orders");
  await page.getByRole("heading", { name: "Order performance" }).waitFor();
  console.log("PASS date-selectable report and eight CSV exports");
  await page.goto(url + "/assistant");
  await page
    .getByRole("textbox", { name: "Your question", exact: true })
    .fill("How much cash is available?");
  await page.getByRole("button", { name: "Ask companion" }).click();
  await page.getByRole("link", { name: /Review supporting records/ }).waitFor();
  console.log("PASS evidence-linked companion");
} finally {
  await browser.close();
}

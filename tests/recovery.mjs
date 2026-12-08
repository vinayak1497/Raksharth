import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID, randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
const env = parseEnv(await readFile("Secret/.env", "utf8"));
const base = process.env.TEST_APP_URL || "http://localhost:3000";
const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SECRET_KEY || env.SUPABASE_Service_Role_Key,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const email = "raksharth.auth." + randomUUID().slice(0, 8) + "@example.org";
const password = randomBytes(24).toString("hex");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
async function verify(type) {
  const r = await admin.auth.admin.generateLink({
    type,
    email,
    ...(type === "signup" ? { password } : {}),
  });
  if (r.error) throw Error("Hosted fixture link unavailable: " + r.error.code);
  const hash = r.data.properties.hashed_token;
  await page.goto(
    base + "/auth/verify#" + new URLSearchParams({ token_hash: hash, type }),
  );
  await page.getByRole("button", { name: "Confirm and continue" }).click();
  return hash;
}
try {
  await verify("signup");
  await page.getByRole("button", { name: "Load fictional bakery" }).click();
  await page.getByRole("heading", { name: "Business overview" }).waitFor();
  await page.getByLabel("Account menu").click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();
  const used = await verify("recovery");
  await page.getByRole("heading", { name: "Choose a new password" }).waitFor();
  await page.getByLabel("Password", { exact: true }).fill(password + "new");
  await page.getByRole("button", { name: "Update password" }).click();
  await page.getByRole("heading", { name: "Business overview" }).waitFor();
  const second = await browser.newPage();
  await second.goto(
    base +
      "/auth/verify#" +
      new URLSearchParams({ token_hash: used, type: "recovery" }),
  );
  await second.getByRole("button", { name: "Confirm and continue" }).click();
  await second.getByRole("alert").waitFor();
  await second.goto(base + "/dashboard");
  await second.getByRole("heading", { name: "Welcome back" }).waitFor();
  assert.equal(new URL(second.url()).pathname, "/login");
  console.log(
    "PASS hosted signup token, explicit bakery seed, recovery, new password and single-use token rejection",
  );
} finally {
  await browser.close();
}

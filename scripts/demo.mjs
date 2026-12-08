import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const env = parseEnv(await readFile("Secret/.env", "utf8"));
const options = { auth: { persistSession: false, autoRefreshToken: false } };
await mkdir(".local", { recursive: true });
const file = ".local/demo-login.json";
let login;
if (existsSync(file)) {
  login = JSON.parse(await readFile(file, "utf8"));
} else {
  login = {
    email: "bakery.demo." + randomUUID().slice(0, 10) + "@example.org",
    password: randomBytes(24).toString("base64url"),
  };
  await writeFile(file, JSON.stringify(login, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
}
const user = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  options,
);
let signed = await user.auth.signInWithPassword(login);
if (signed.error) {
  const admin = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SECRET_KEY || env.SUPABASE_Service_Role_Key,
    options,
  );
  const { error } = await admin.auth.admin.createUser({
    ...login,
    email_confirm: true,
    user_metadata: { purpose: "Fictional bakery demonstration" },
  });
  if (error) throw Error("Demo account creation unavailable: " + error.code);
  signed = await user.auth.signInWithPassword(login);
}
if (signed.error) throw Error("Demo login unavailable");
const { data, error } = await user.rpc("rk_workspace");
if (error) throw Error("Apply database migrations before loading the demo.");
if (!data.business?.ready) {
  const seeded = await user.rpc("rk_save", {
    action: "demo",
    payload: {},
    token: randomUUID(),
  });
  if (seeded.error) throw Error("Unable to seed the demonstration.");
}
console.log(
  "Bakery workspace ready. Local login is in .local/demo-login.json.",
);

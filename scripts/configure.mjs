import { readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
const source = parseEnv(readFileSync("Secret/.env", "utf8"));
const allowed = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "AI_PROVIDER",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "GOOGLE_MAPS_API_KEY",
  "OLLAMA_MODEL",
  "OLLAMA_URL",
];
const lines = allowed
  .filter((k) => source[k])
  .map((k) => k + "=" + JSON.stringify(source[k]));
writeFileSync(
  ".env.local",
  [...lines, "NEXT_PUBLIC_APP_URL=http://localhost:3000", ""].join("\n"),
  { flag: "wx" },
);
console.log("Created local application configuration.");

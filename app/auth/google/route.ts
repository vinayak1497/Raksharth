import { NextResponse } from "next/server";
import { client } from "@/lib/server";
export async function GET() {
  const db = await client();
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: base + "/auth/callback" },
  });
  return NextResponse.redirect(
    error || !data.url ? new URL("/login?expired=1", base) : data.url,
  );
}

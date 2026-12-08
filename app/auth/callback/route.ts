import { NextRequest, NextResponse } from "next/server";
import { client } from "@/lib/server";
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const db = await client();
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (code && !(await db.auth.exchangeCodeForSession(code)).error)
    return NextResponse.redirect(
      new URL(
        req.nextUrl.searchParams.get("flow") === "reset"
          ? "/reset-password"
          : "/dashboard",
        base,
      ),
    );
  return NextResponse.redirect(new URL("/login?expired=1", base));
}

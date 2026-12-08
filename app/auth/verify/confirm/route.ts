import { NextRequest, NextResponse } from "next/server";
import { client } from "@/lib/server";
export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  if (
    !body ||
    !["signup", "recovery"].includes(body.type) ||
    typeof body.token_hash !== "string" ||
    body.token_hash.length > 256
  )
    return new Response(null, { status: 400 });
  const { error } = await (
    await client()
  ).auth.verifyOtp({ type: body.type, token_hash: body.token_hash });
  return NextResponse.json(
    { verified: !error },
    { status: error ? 400 : 200, headers: { "cache-control": "no-store" } },
  );
}

import { client } from "@/lib/server";
import { z } from "zod";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response("Unavailable", { status: 404 });
  const db = await client();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return new Response("Sign in required", { status: 401 });
  for (const ext of ["png", "jpg"]) {
    const { data } = await db.storage
      .from("rk-receipts")
      .download(user.id + "/" + id + "/receipt." + ext);
    if (data)
      return new Response(data, {
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
          "Content-Disposition": 'attachment; filename="receipt.' + ext + '"',
        },
      });
  }
  return new Response("No receipt available for this transaction.", {
    status: 404,
  });
}

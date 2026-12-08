"use server";
import { client } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
export async function attachReceipt(form: FormData) {
  const db = await client();
  const {
    data: { user },
  } = await db.auth.getUser();
  const id = form.get("transaction");
  const file = form.get("receipt");
  if (
    !user ||
    !z.uuid().safeParse(id).success ||
    !(file instanceof File) ||
    !file.size ||
    file.size > 768000
  )
    return "Choose a PNG or JPEG image under 750 KiB.";
  const tx = await db
    .from("rk_transactions")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!tx.data) return "Transaction unavailable.";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!png && !jpg) return "The file must contain a PNG or JPEG image.";
  const { error } = await db.storage
    .from("rk-receipts")
    .upload(user.id + "/" + id + "/receipt." + (png ? "png" : "jpg"), bytes, {
      contentType: png ? "image/png" : "image/jpeg",
      upsert: false,
    });
  if (error)
    return "Upload unavailable or a receipt of this type already exists.";
  revalidatePath("/finance/transactions");
  return "Receipt attached.";
}

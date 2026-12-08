"use client";
import { useState } from "react";
import { attachReceipt } from "@/app/receipt";
export function Receipt({ id, attached }: { id: string; attached: boolean }) {
  const [status, setStatus] = useState("");
  return (
    <details>
      <summary>Receipt</summary>
      <form
        className="record-form"
        action={async (data) => {
          setStatus("Uploading…");
          try {
            setStatus(await attachReceipt(data));
          } catch {
            setStatus("Upload failed. Check file size and try again.");
          }
        }}
      >
        <input type="hidden" name="transaction" value={id} />
        <label>
          Receipt image, up to 750 KiB
          <input
            type="file"
            name="receipt"
            accept="image/png,image/jpeg"
            required
          />
        </label>
        <button className="secondary">Attach image</button>
        <span role="status">{status}</span>
      </form>
      {(attached || status === "Receipt attached.") && (
        <a download href={"/api/receipts/" + id}>
          Download attached receipt
        </a>
      )}
    </details>
  );
}

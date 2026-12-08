"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Verify() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function confirm() {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const token = p.get("token_hash"),
      kind = p.get("type");
    setBusy(true);
    try {
      const res = await fetch("/auth/verify/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token_hash: token, type: kind }),
      });
      if (!res.ok) throw Error();
      history.replaceState(null, "", "/auth/verify");
      router.replace(kind === "recovery" ? "/reset-password" : "/dashboard");
      router.refresh();
    } catch {
      setError("This link is invalid or expired. Request a fresh link.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="narrow">
      <h1>Confirm your account link</h1>
      <p>Continue to confirm this request and open your account.</p>
      <button onClick={confirm} disabled={busy}>
        {busy ? "Verifying…" : "Confirm and continue"}
      </button>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

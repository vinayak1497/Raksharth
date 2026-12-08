"use client";
import { useState } from "react";
import Link from "next/link";
import { ask } from "@/app/companion";
export function Assistant({ provider }: { provider: string }) {
  const [q, setQ] = useState("Which opportunity should I review first?");
  const [answer, setAnswer] = useState<{
    text: string;
    href: string;
    mode: string;
  }>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="panel record-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setBusy(true);
        setErr("");
        try {
          setAnswer(await ask(q, data.has("model")));
        } catch {
          setErr("Unable to retrieve a response. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Your question
        <textarea
          maxLength={400}
          required
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {["gemini", "ollama"].includes(provider) && (
        <label className="check">
          <input type="checkbox" name="model" />
          Use {provider === "gemini" ? "cloud Gemini" : "local Ollama"} to
          classify this question. The provider receives your question and
          eligible action labels.
        </label>
      )}
      <button disabled={busy}>
        {busy ? "Checking records…" : "Ask companion"}
      </button>
      {err && <p role="alert">{err}</p>}
      {answer && (
        <div className="result" role="status">
          <small>{answer.mode}</small>
          <p>{answer.text}</p>
          <Link href={answer.href}>Review supporting records →</Link>
        </div>
      )}
    </form>
  );
}

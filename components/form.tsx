"use client";
import { useState, useRef, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { submit } from "@/app/actions";
import { money, type Assessment } from "@/lib/types";
export function Form({
  action,
  label,
  children,
  secondary = false,
  onSaved,
  confirm,
  inline = false,
}: {
  action: string;
  label: string;
  children?: ReactNode;
  secondary?: boolean;
  onSaved?: () => void;
  confirm?: string;
  inline?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const key = useRef("");
  const fingerprint = useRef("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Assessment>();
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || (confirm && !window.confirm(confirm))) return;
    const form = e.currentTarget;
    const payload = new FormData(form);
    const fp = JSON.stringify([...payload]);
    if (fp !== fingerprint.current || !key.current) {
      key.current = crypto.randomUUID();
      fingerprint.current = fp;
    }
    lock.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    setResult(undefined);
    try {
      const r = await submit(action, payload, key.current);
      if (r.error) {
        setError(r.error);
        return;
      }
      key.current = "";
      if (r.to) {
        router.push(r.to);
        router.refresh();
      } else if (r.assessment) setResult(r.assessment);
      else {
        setMessage(r.message || "Saved.");
        onSaved?.();
        router.refresh();
      }
    } catch {
      setError(
        "Connection interrupted. Retry this submission to check its result.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form onSubmit={send} className={inline ? "inline-form" : "record-form"}>
      {children}
      <button
        disabled={busy}
        className={secondary ? "button secondary" : "button"}
      >
        {busy ? "Working…" : label}
      </button>
      {message && (
        <span role="status" className="success">
          {message}
        </span>
      )}
      {error && (
        <span role="alert" className="error">
          {error}
        </span>
      )}
      {result && (
        <div className="result" role="status">
          <strong>{result.classification}</strong>
          <p>
            Estimated contribution {money(result.contribution)} · Cash shortfall{" "}
            {money(result.gap)}
          </p>
          {result.includes_loss && (
            <p>At least one selected order has a nonpositive contribution.</p>
          )}
          <small>
            {action === "combined"
              ? "Assumes the selected orders incur their remaining upfront costs together."
              : "Assumes the additional advance is received before production."}{" "}
            Your ledger is unchanged.
          </small>
        </div>
      )}
    </form>
  );
}
export function Field({
  name,
  label,
  type = "text",
  value,
  required = false,
  min,
  step,
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string | number;
  required?: boolean;
  min?: number;
  step?: string;
  placeholder?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        min={min ?? (type === "number" ? 0 : undefined)}
        step={step ?? (type === "number" ? "0.01" : undefined)}
        placeholder={placeholder}
        maxLength={type === "password" ? 256 : 2000}
        autoComplete={
          type === "email"
            ? "email"
            : type === "password"
              ? name === "password"
                ? "current-password"
                : "new-password"
              : undefined
        }
      />
    </label>
  );
}
export function Pick({
  name,
  label,
  options,
  value,
  optional = false,
}: {
  name: string;
  label: string;
  options: (string | [string, string])[];
  value?: string;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        name={name}
        defaultValue={value}
        required={!optional}
      >
        {optional && <option value="">Unlinked</option>}
        {options.map((x) => {
          const [v, l] = Array.isArray(x) ? x : [x, x];
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </label>
  );
}
export function Hidden({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

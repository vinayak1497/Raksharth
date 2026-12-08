"use client";
import { useState } from "react";
import Link from "next/link";
import { discover } from "@/app/discover";
export function Discovery() {
  const [results, setResults] = useState<
    {
      id: string;
      name: string;
      address: string;
      link: string;
      credit: string;
    }[]
  >([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className="disclosure">
      <summary>Discover local businesses</summary>
      <form
        className="record-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setBusy(true);
          try {
            const r = await discover(String(data.get("query")));
            setResults(r.results);
            setMessage(r.message);
          } catch {
            setMessage("Search is currently unavailable.");
            setResults([]);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Business type and location
          <input
            name="query"
            placeholder="e.g. Event planners in Mumbai"
            required
            maxLength={140}
          />
        </label>
        <small>
          Search uses this workspace’s configured Google Places service.
        </small>
        <button disabled={busy}>{busy ? "Searching…" : "Search places"}</button>
      </form>
      <p role="status">{message}</p>
      {results.length > 0 && (
        <>
          <p>Google Maps</p>
          {results.map((r) => (
            <div className="line" key={r.id}>
              <div>
                <a href={r.link} rel="noreferrer" target="_blank">
                  {r.name}
                </a>
                <p>{r.address}</p>
                {r.credit && <small>{r.credit}</small>}
              </div>
              <Link
                href={"/opportunities/new?place=" + encodeURIComponent(r.id)}
              >
                Record an enquiry
              </Link>
            </div>
          ))}
        </>
      )}
    </details>
  );
}

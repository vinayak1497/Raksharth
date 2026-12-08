"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="narrow">
      <h1>Workspace unavailable</h1>
      <p>Check your connection and try loading this page again.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}

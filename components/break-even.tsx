"use client";
import { useState } from "react";
import { breakEven } from "@/lib/analytics.mjs";
function paise(value: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export function BreakEven() {
  const [fixed, setFixed] = useState("");
  const [unit, setUnit] = useState("");
  const n = breakEven(paise(fixed), paise(unit));
  return (
    <div className="fields">
      <label>
        Fixed costs (₹)
        <input
          type="number"
          min="0"
          step=".01"
          value={fixed}
          onChange={(e) => setFixed(e.target.value)}
        />
      </label>
      <label>
        Contribution per unit (₹)
        <input
          type="number"
          min="0"
          step=".01"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
      </label>
      <output aria-live="polite">
        {n == null
          ? "Enter fixed costs and positive unit contribution."
          : n + " units to break even."}
      </output>
    </div>
  );
}

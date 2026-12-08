"use client";
import { useState } from "react";
import type { Business } from "@/lib/types";
import { Brand } from "./brand";
import { Form, Field, Pick, Hidden } from "./form";
import { rupees } from "@/lib/types";
const steps = [
  "Business identity",
  "Products and services",
  "Financial profile",
  "Operations",
  "Business goals",
  "Integrations",
];
export function Onboarding({ b }: { b: Business | null }) {
  const [step, setStep] = useState(
    Math.max(0, Math.min(5, Number(b?.profile.step) || 0)),
  );
  const [name, setName] = useState(b?.name || "");
  return (
    <main className="narrow">
      <Brand />
      <p>Business setup · {step + 1} of 6</p>
      <progress max={6} value={step + 1} />
      <h1>{steps[step]}</h1>
      <Form
        key={step}
        action={step === 5 ? "onboard" : "profile"}
        label={step === 5 ? "Open dashboard" : "Save and continue"}
        onSaved={() => setStep(Math.min(step + 1, 5))}
      >
        <Hidden name="profile.step" value={String(Math.min(step + 1, 5))} />
        {step === 0 ? (
          <>
            <label>
              Business name
              <input
                name="name"
                required
                maxLength={160}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <Pick
              name="profile.category"
              value={b?.profile.category}
              label="Business category"
              options={[
                "Bakery and food",
                "Retail",
                "Freelancing",
                "Professional services",
                "Clothing and fashion",
                "Home-based business",
                "Manufacturing",
                "Other",
              ]}
            />
            {["city", "state", "description", "contact"].map((k) => (
              <Field
                key={k}
                name={"profile." + k}
                label={k[0].toUpperCase() + k.slice(1)}
                value={b?.profile[k]}
              />
            ))}
          </>
        ) : (
          <Hidden name="name" value={name} />
        )}
        {step === 1 && (
          <>
            <p>Add a first catalogue item, or continue to skip this step.</p>
            <Field
              name="profile.product_name"
              label="Product or service name"
              value={b?.profile.product_name}
            />
            <Field
              name="profile.product_price"
              label="Unit price (₹)"
              type="number"
              value={b?.profile.product_price}
            />
            <Field
              name="profile.product_cost"
              label="Unit cost (₹)"
              type="number"
              value={b?.profile.product_cost}
            />
            <Field
              name="profile.product_stock"
              label="Initial stock"
              type="number"
              step="1"
              value={b?.profile.product_stock}
            />
          </>
        )}
        {step === 2 && (
          <>
            <p>
              Leave unknown amounts blank. Enter zero when you know there is
              none.
            </p>
            {(
              [
                ["opening", "Opening business cash"],
                ["reserve", "Minimum reserve"],
                ["commitments", "Existing immediate commitments"],
              ] as const
            ).map(([k, l]) => (
              <Field
                key={k}
                name={k}
                label={l + " (₹)"}
                type="number"
                value={rupees(b?.[k])}
              />
            ))}
            {[
              "Monthly revenue",
              "Monthly fixed expenses",
              "Outstanding receivables",
              "Outstanding payables",
            ].map((k) => (
              <Field
                key={k}
                name={"profile." + k}
                label={k + " estimate (₹)"}
                type="number"
                value={b?.profile[k]}
              />
            ))}
          </>
        )}
        {step === 3 &&
          [
            "Team size",
            "Production capacity",
            "Fulfilment duration",
            "Operating days",
          ].map((k) => (
            <Field
              key={k}
              name={"profile." + k}
              label={k}
              value={b?.profile[k]}
            />
          ))}
        {step === 4 && (
          <Pick
            name="profile.goal"
            label="Primary business goal"
            value={b?.profile.goal}
            options={[
              "Increase profitability",
              "Improve cash flow",
              "Find more customers",
              "Reduce expenses",
              "Automate operations",
              "Improve customer retention",
              "Expand the business",
            ]}
          />
        )}
        {step === 5 && (
          <p>
            Manual payments and the communication simulator are available
            immediately. External messaging and payment processing are optional.
          </p>
        )}
      </Form>
      {step > 0 && (
        <button className="secondary" onClick={() => setStep(step - 1)}>
          Back
        </button>
      )}
      {step === 0 && (
        <aside className="callout">
          <h3>Explore the bakery example</h3>
          <p>
            Load three fictional orders and ₹7,000 opening cash into this new
            workspace.
          </p>
          <Form action="demo" label="Load fictional bakery" secondary />
        </aside>
      )}
    </main>
  );
}

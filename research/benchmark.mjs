import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { parseEnv } from "node:util";
import { performance } from "node:perf_hooks";
import { database } from "../tests/database.mjs";
import { generate } from "../lib/provider.mjs";
const scenarios = JSON.parse(await readFile("research/scenarios.json", "utf8"));
const env = {
  ...(existsSync(".env.local")
    ? parseEnv(await readFile(".env.local", "utf8"))
    : {}),
  ...process.env,
};
const db = await database();
const methods = {};
function metrics(rows, chosen) {
  const n = rows.length;
  const calc = rows.filter(
    (r) => r.value?.contribution === r.expected.contribution,
  );
  const feasible = rows.filter(
    (r) => r.value?.classification === r.expected.classification,
  );
  const gaps = rows.filter((r) => r.value?.gap === r.expected.gap);
  const selected = scenarios.find((s) => s.id === chosen);
  return {
    cases: n,
    contribution_exact: calc.length / n,
    classification_exact: feasible.length / n,
    shortfall_exact: gaps.length / n,
    bakery_top_choice: chosen,
    top_choice_correct: chosen === "bakery-b",
    regret_paise:
      selected?.expected.classification === "Feasible"
        ? 900000 - selected.expected.contribution
        : 900000,
    execution_cost: null,
  };
}
function rank(rows) {
  return rows
    .slice(0, 3)
    .sort(
      (a, b) =>
        Number(b.value?.classification === "Feasible") -
          Number(a.value?.classification === "Feasible") ||
        (b.value?.contribution ?? 0) - (a.value?.contribution ?? 0),
    )[0].id;
}
try {
  let t = performance.now();
  const a = scenarios.map((s) => ({
    ...s,
    value: {
      classification:
        s.inputs.revenue > 0 ? "Feasible" : "Financially infeasible",
    },
  }));
  methods.revenue = {
    ...metrics(a, "bakery-a"),
    contribution_exact: null,
    shortfall_exact: null,
    latency_ms: performance.now() - t,
    rows: a,
  };
  t = performance.now();
  const rows = [];
  for (const s of scenarios) {
    const i = s.inputs;
    const {
      rows: [r],
    } = await db.query("select rk_private.assess($1,$2,$3,$4,$5) as value", [
      i.revenue,
      i.cost,
      i.upfront,
      i.liquid,
      i.capacity,
    ]);
    rows.push({ ...s, value: r.value });
  }
  methods.rules = {
    ...metrics(rows, rank(rows)),
    latency_ms: performance.now() - t,
    rows,
  };
  const model =
    env.AI_PROVIDER === "ollama"
      ? env.OLLAMA_MODEL
      : env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const previous = process.argv.includes("--retry-pending")
    ? JSON.parse(await readFile("research/results.json", "utf8"))
    : null;
  if (
    previous &&
    (previous.provider !== env.AI_PROVIDER ||
      previous.temperature !== 0 ||
      JSON.stringify(previous.methods.rules.rows) !== JSON.stringify(rows) ||
      previous.methods.single_agent.model !== model)
  )
    throw Error(
      "Fixture or model configuration changed. Run a fresh comparison.",
    );
  for (const mode of ["single_agent", "validated_workflow"]) {
    if (previous && previous.methods[mode].status !== "pending") {
      methods[mode] = previous.methods[mode];
      continue;
    }
    const prior = previous?.methods[mode];
    const priorFailures = prior
      ? [
          ...(prior.prior_failures || []),
          {
            at: previous.ran_at,
            reason: prior.reason,
            latency_ms: prior.latency_ms,
          },
        ]
      : [];
    t = performance.now();
    try {
      const input = rows.map((r) => [
        r.id,
        ...Object.values(r.inputs),
        r.value.contribution,
        r.value.gap,
        r.value.classification,
      ]);
      let attempts = 0;
      const request = async (prompt) => {
        while (true) {
          attempts++;
          try {
            return await generate(prompt, env);
          } catch (e) {
            if (attempts >= 2 || !e.message.includes("503")) throw e;
            await new Promise((resolve) => setTimeout(resolve, 1200));
          }
        }
      };
      const response = await request(
        'Evaluate the synthetic orders in integer paise. Each row lists ID, revenue, cost, upfront cost, liquid cash, capacity, tool contribution, tool shortfall and tool classification. Return JSON {"orders":[{"id":"...","contribution":null or integer,"gap":null or integer,"classification":"..."}],"top":"one exact bakery order ID"}. Rank only the three bakery orders for top. ' +
          JSON.stringify(input),
      );
      if (
        !["bakery-a", "bakery-b", "bakery-c"].includes(response?.top) ||
        !Array.isArray(response?.orders) ||
        response.orders.length !== rows.length ||
        new Set(response.orders.map((o) => o.id)).size !== rows.length
      )
        throw Error("Invalid structured output");
      const predictions = rows.map((r) => {
        const v = response.orders.find((o) => o.id === r.id);
        if (
          !v ||
          !("gap" in v) ||
          !("contribution" in v) ||
          typeof v.classification !== "string"
        )
          throw Error("Invalid structured output");
        return { ...r, value: v };
      });
      const unsupported = predictions.reduce(
        (n, r, i) =>
          n +
          ["classification", "gap", "contribution"].filter(
            (k) => r.value[k] !== rows[i].value[k],
          ).length,
        0,
      );
      const reported = mode === "validated_workflow" ? rows : predictions;
      methods[mode] = {
        status: "ok",
        prior_failures: priorFailures,
        model,
        attempts,
        structured_output_valid: true,
        unsupported_model_field_rate: unsupported / (3 * rows.length),
        latency_ms: performance.now() - t,
        ...metrics(
          reported,
          mode === "validated_workflow" ? rank(rows) : response.top,
        ),
        rows: reported,
      };
    } catch (error) {
      methods[mode] = {
        status:
          error.message === "Invalid structured output" ? "invalid" : "pending",
        structured_output_valid:
          error.message === "Invalid structured output" ? false : null,
        prior_failures: priorFailures,
        model,
        reason: error.message,
        latency_ms: performance.now() - t,
      };
    }
  }
  const result = {
    ran_at: new Date().toISOString(),
    unit: "paise",
    provider: env.AI_PROVIDER || "deterministic",
    temperature: 0,
    methods,
  };
  await writeFile(
    "research/results.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  const summary = [
    "# Benchmark run",
    "",
    result.ran_at,
    "",
    "| Method | Status | Classification | Bakery choice | Regret (₹) |",
    "|---|---|---:|---|---:|",
    ...Object.entries(methods).map(
      ([k, m]) =>
        "| " +
        [
          k,
          m.status || "ok",
          m.classification_exact == null
            ? "—"
            : (m.classification_exact * 100).toFixed(1) + "%",
          m.bakery_top_choice || "—",
          m.regret_paise == null ? "—" : m.regret_paise / 100,
        ].join(" | ") +
        " |",
    ),
    "",
    "Regret is the contribution foregone when the selected order cannot be funded. Provider cost was unavailable. This small controlled dataset measures consistency with fixture labels.",
  ];
  await writeFile("research/RESULTS.md", summary.join("\n") + "\n");
  console.log(summary.join("\n"));
} finally {
  await db.close();
}

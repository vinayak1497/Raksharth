export async function generate(prompt, env = process.env) {
  const provider = (env.AI_PROVIDER || "deterministic").toLowerCase();
  const signal = AbortSignal.timeout(18000);
  if (provider === "gemini" && env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || "gemini-flash-lite-latest";
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      },
    );
    if (!res.ok) throw Error("Gemini HTTP " + res.status);
    const body = await res.json();
    return JSON.parse(
      body.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text)
        .join("") || "null",
    );
  }
  if (provider === "ollama" && env.OLLAMA_MODEL) {
    const res = await fetch(
      new URL("/api/generate", env.OLLAMA_URL || "http://localhost:11434"),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal,
        body: JSON.stringify({
          model: env.OLLAMA_MODEL,
          prompt,
          format: "json",
          stream: false,
          options: { temperature: 0 },
        }),
      },
    );
    if (!res.ok) throw Error("Ollama HTTP " + res.status);
    return JSON.parse((await res.json()).response);
  }
  throw Error("No model configured");
}
export const topics = ["opportunity", "cash", "receivables", "expenses"];
export function localTopic(question) {
  if (/invoic|receiv|unpaid|outstanding/i.test(question)) return "receivables";
  if (/expense|spent|cost/i.test(question)) return "expenses";
  if (/cash|balance|next week/i.test(question)) return "cash";
  return "opportunity";
}
export function validateTopic(value) {
  if (
    !value ||
    !topics.includes(value.topic) ||
    Object.keys(value).length !== 1
  )
    throw Error("Unsupported response");
  return value.topic;
}

// Inputs and outputs are integer paise. Percentages use basis points.
export function expectedValue(contribution, probabilityBps, acquisitionCost) {
  if (contribution == null || probabilityBps == null || acquisitionCost == null)
    return null;
  if (
    ![contribution, probabilityBps, acquisitionCost].every(
      Number.isSafeInteger,
    ) ||
    probabilityBps < 0 ||
    probabilityBps > 10000 ||
    acquisitionCost < 0
  )
    throw Error("Invalid expected-value input");
  const weighted = BigInt(contribution) * BigInt(probabilityBps);
  return (
    Number((weighted + (weighted < 0n ? -5000n : 5000n)) / 10000n) -
    acquisitionCost
  );
}
export function breakEven(fixed, unitContribution) {
  return fixed == null || unitContribution == null || unitContribution <= 0
    ? null
    : Number(
        (BigInt(fixed) + BigInt(unitContribution) - 1n) /
          BigInt(unitContribution),
      );
}
export function operatingProfit(contribution, expenses) {
  return contribution == null || expenses == null
    ? null
    : contribution - expenses;
}
export function forecast(opening, movements, start, days) {
  let balance = opening;
  const output = [];
  for (let i = 0; i <= days; i++) {
    const day = new Date(Date.parse(start + "T00:00:00Z") + i * 86400000)
      .toISOString()
      .slice(0, 10);
    const delta = movements
      .filter((m) => m.date === day)
      .reduce((s, m) => s + m.amount, 0);
    if (balance !== null) balance += delta;
    output.push({ day, balance, delta });
  }
  return output;
}
export function csv(rows) {
  return rows
    .map((row) =>
      row
        .map((x) => {
          const s = String(x ?? "");
          return (
            '"' +
            (/^[=+@\-\t\r]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}

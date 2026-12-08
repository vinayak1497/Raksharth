import { Form, Hidden } from "./form";
import { Disclosure } from "./ui";
export function ImportForm({ kind }: { kind: "opportunity" | "transaction" }) {
  const headers =
    kind === "opportunity"
      ? "name,qty,price,cost,upfront"
      : "kind,amount,category,method,occurred_on,opportunity";
  return (
    <Disclosure title="Import CSV">
      <p>
        Paste up to 50 rows with these column headings. Amounts are in rupees.
        Each import is saved together.
      </p>
      <code>{headers}</code>
      <Form action="import" label="Import records">
        <Hidden name="kind" value={kind} />
        <label>
          CSV rows
          <textarea
            name="csv"
            maxLength={80000}
            required
            placeholder={headers}
          />
        </label>
      </Form>
    </Disclosure>
  );
}

import { Form } from "./form";
import { Disclosure } from "./ui";
import { open, type Workspace } from "@/lib/types";
export function Combined({ w }: { w: Workspace }) {
  const items = w.opportunities.filter(open);
  if (items.length < 2) return null;
  return (
    <Disclosure title="Check orders together">
      <p>
        Test whether the same cash and stock can cover several open orders at
        once.
      </p>
      <Form action="combined" label="Check selection">
        {items.map((o) => (
          <label className="check" key={o.id}>
            <input type="checkbox" name="selection" value={o.id} />
            {o.name}
          </label>
        ))}
      </Form>
    </Disclosure>
  );
}

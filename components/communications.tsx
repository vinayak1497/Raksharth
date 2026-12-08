import Link from "next/link";
import type { Workspace } from "@/lib/types";
import { Field, Form, Hidden } from "./form";
import { Disclosure } from "./ui";
export function Enquiries({ w }: { w: Workspace }) {
  const messages = w.events.filter(
    (e) => e.kind === "message" && e.detail.mode === "Incoming enquiry",
  );
  return (
    <>
      <h2>Incoming enquiries</h2>
      {!messages.length && (
        <p>
          Record an incoming message above to create an opportunity from the
          customer requirements.
        </p>
      )}
      {messages.map((m) => {
        const linked = w.events.find(
          (e) => e.kind === "Enquiry linked" && e.detail.message === m.id,
        )?.opportunity;
        return (
          <section className="panel" key={m.id}>
            <p>{m.detail.text}</p>
            {linked ? (
              <Link href={"/opportunities/" + linked}>
                Open linked opportunity
              </Link>
            ) : (
              <Disclosure title="Prepare opportunity draft">
                <Form action="convertEnquiry" label="Create opportunity draft">
                  <Hidden name="message" value={m.id} />
                  <Field name="name" label="Opportunity title" required />
                  <Field
                    name="qty"
                    label="Requested quantity"
                    type="number"
                    step="1"
                    min={1}
                    required
                  />
                  <small>
                    The original enquiry is retained. Add pricing, costs,
                    customer and stock before approval.
                  </small>
                </Form>
              </Disclosure>
            )}
          </section>
        );
      })}
    </>
  );
}

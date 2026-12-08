# Architecture

## System components

```mermaid
flowchart LR
 Owner[Owner browser] --> Next[Next.js server components and actions]
 Next --> Auth[Supabase Auth]
 Next --> RPC[Owner-scoped PostgreSQL RPCs]
 RPC --> DB[(Business records and immutable activity)]
 Next --> Context[Financial companion]
 Context --> Guard[Structured output validation]
 Context -. opt-in .-> Model[Gemini or Ollama]
 Next -. owner search .-> Places[Google Places]
```

## Financial decision

```mermaid
flowchart TD
 A[Quote, costs and stock] --> B[Compute contribution]
 C[Opening cash plus posted movements] --> D[Subtract reserve and other commitments]
 B --> E[Compare remaining upfront costs and capacity]
 D --> E
 E --> F[Save assessment snapshot]
 F --> G{Feasible now?}
 G -- Yes --> H[Owner approves and reserves resources]
 G -- No --> I[Revise estimate or simulate terms]
 I --> E
 H --> J[Recheck before converting]
```

## Companion orchestration

```mermaid
sequenceDiagram
 actor Owner
 participant Server
 participant Intent
 participant Engine
 participant Recommendation
 participant Validator
 Owner->>Server: Ask a question
 Server->>Server: Verify session and load own workspace
 Server->>Intent: Classify supported topic
 Intent-->>Server: Validated topic or local fallback
 Server->>Engine: Retrieve estimate, balance or invoice facts
 Engine-->>Recommendation: Evidence and permissible next actions
 Recommendation->>Validator: Proposed action code
 Validator-->>Server: Approved template or rule fallback
 Server->>Server: Log response and processing mode
 Server-->>Owner: Explain result and link to source
```

## Relationships

```mermaid
erDiagram
 AUTH_USER ||--o| BUSINESS : owns
 BUSINESS ||--o{ CUSTOMER : maintains
 BUSINESS ||--o{ PRODUCT : stocks
 CUSTOMER o|--o{ OPPORTUNITY : requests
 PRODUCT o|--o{ OPPORTUNITY : supplies
 OPPORTUNITY ||--o| SALES_ORDER : converts
 SALES_ORDER ||--o| INVOICE : bills
 OPPORTUNITY o|--o{ FINANCIAL_TRANSACTION : attributes
 BUSINESS ||--o{ FINANCIAL_TRANSACTION : records
 BUSINESS ||--o{ EVENT : audits
 OPPORTUNITY o|--o{ EVENT : explains
 AUTH_USER ||--o{ REQUEST : deduplicates
```

## Opportunity lifecycle

```mermaid
stateDiagram-v2
 [*] --> Enquiry
 Enquiry --> Qualified
 Qualified --> Proposal
 Enquiry --> Approved
 Qualified --> Approved
 Proposal --> Approved
 Approved --> Enquiry: reopen
 Approved --> Ordered: recheck and convert
 Enquiry --> Archived
 Proposal --> Archived
 Ordered --> Fulfilled: owner confirms
```

An invoice can be issued before fulfilment. Recording a receipt affects cash exactly once, including when it predates the invoice. Invoice issuance changes billed revenue without moving cash. Fulfilment releases the order's residual production reservation. Estimates use a single upfront funding period, with no automatic release of another order's reservation on an unrelated expense.


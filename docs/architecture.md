# SVC Fleet architecture

## Applications and shared services

| Component | Responsibility |
| --- | --- |
| **SVC Fleet PWA** | Vehicle profiles, private documents, reminders, service, expenses, recurring schedules, loans, and vehicle cash reports. |
| **SVC Billing PWA** | Client invoices, collections, supplier GST review, and GSTIN-wide tax reports. |
| **Existing Supabase project** | A common Auth tenant, Postgres vehicle identities and business records, private Storage, and jobs for recurring entries and reminders. |

Use React, TypeScript, and Vite for the separate Fleet frontend. It has its own URL, manifest, icons, and service worker. Use the existing SVC account on both frontends. Cache static shell assets. Keep payment, document, profile, and authentication requests on the network.

## Repository and release ownership

The `svc-fleet` repository is the Fleet frontend and its product documentation. Keep Fleet-owned migrations and functions in this repository. Apply them once to the existing Supabase project using its shared migration history. Verify the live schema against the Billing contracts before applying any Fleet migration. The Billing UI for the GST summary ships from the Billing repository.

Implement and verify migrations in a local Supabase stack or a development environment before applying them to the shared project. Compare types, functions, row policies, grants, and existing rows against the live baseline. Regenerate types in both apps when their API contracts change. Test Billing invoice creation, viewing, and collections through their normal entry points before rollout.

## Existing contracts

| Existing source | Fleet use |
| --- | --- |
| `vehicles.id` | Stable bigint join key for shared assets. |
| `vehicles.reg_number`, `vehicle_type`, and `is_active` | Current Billing identifier, asset hints, and active status. `reg_number` is required by the current app and database. |
| `invoices` and `vehicle_billing_ledger` | Issued invoice status, invoice date, billing month, and pre-GST revenue allocations. |
| `payments` and `payment_allocations` | Receipt date and amount allocated to each invoice. |
| `settings.gstin` | Current SVC registration available to prefill the recipient GSTIN. Store the GSTIN observed on every reviewed supplier invoice. |

The confirmed pilot records already have Billing identity and ledger history. Active vehicle data can render before it has a Fleet profile. Preserve historical identifier values on existing equipment rows and introduce explicit Fleet machine identifiers. For new road vehicles, validate a complete registration against existing rows before creating a shared record. A new tipper stays in onboarding until its registration is verified. Its provisional label belongs to onboarding.

## Phase 1 implementation

The first migration adds `vehicle_profiles`, `vehicle_meter_readings`, and `fleet_operators`. The `fleet_can_access()` function checks whether the current Auth user is enrolled. `fleet_create_vehicle()` runs as the signed-in operator and creates the Billing vehicle and Fleet profile in one transaction. The latest reading view uses the reading date and then the row ID, with invoker rights.

## Proposed migrations by phase

Table names describe the planned schema. The Phase 1 implementation should follow the actual column types and constraints of the shared project.

| Phase | Proposed records | Key fields and relationships |
| --- | --- | --- |
| 1 | `vehicle_profiles` | One row per `vehicles.id`. Display name, asset kind, make, model, manufacture year, registered owner, fuel type, chassis number, machine serial, engine number and model, registration date, vehicle class, body type, gross vehicle weight, optional equipment road registration, and timestamps. |
| 1 | `vehicle_meter_readings` | Vehicle ID, meter type of kilometres or hours, value, reading date, and source. Query the latest confirmed reading. |
| 2 | `vehicle_documents`, `vehicle_document_validities` | Vehicle, document type, authority, reference, source file, confirmed fields, predecessor, review state, and validity periods. One insurance PDF can supply multiple validity records. Issuer citations can keep page and extracted evidence per field. |
| 2 | `vehicle_document_requirements`, `vehicle_document_reminders` | Per-vehicle applicability override and reason. Notification rows identify the confirmed validity version, recipient, channel, and lead time to support retries. |
| 3 | `vehicle_expenses`, `vehicle_expense_payments`, `recurring_expense_rules`, `vehicle_service_entries` | Expenses hold vehicle ID, incurred and due dates where relevant, category, gross amount, source, and bill reference. A payment records one actual disbursement and its date. A service entry can link an expense and meter reading. A rule generates one tracked occurrence for each due date. |
| 3 | `supplier_tax_documents`, `supplier_tax_document_amounts` | Shared supplier invoice or adjustment with issuer, recipient GSTIN, reference, invoice date, source file, review status, and GST breakdown by rate and head. Several expenses can link to the same tax document. |
| 4 | `vehicle_loans`, `vehicle_loan_schedules`, `vehicle_loan_installments` | Vehicle, lender, agreement reference, original schedule and version, due date, installment number, amount, principal, interest, balance, and confirmation status. Link the generated expense to the confirmed installment. |
| 5 | Vehicle cash reporting queries | Read invoice, payment, expense, and installment data and group by the relevant date. |
| 6 | GST reconciliation records and Billing report | Tax period, GSTIN, supplier document matching result, reviewed amounts by tax head, and filed or confirmed values from GSTR-3B where captured. |

### Integrity rules

- Use decimal amounts or integer paise. Prorate receipts in paise and distribute the rounding remainder deterministically so the allocated total matches the original payment allocation.
- Use date columns for invoice, expiry, due, and payment dates, and timestamps for events. Use the Indian business calendar for scheduled dates and reminder windows.
- Index foreign keys and the date columns used for report filters. Capture an original identifier and a normalized comparison form where OCR and manual formatting can differ. Check for existing equivalent registrations before adding uniqueness constraints on any normalized column.
- Make a recurring rule occurrence unique by rule ID and due date. Make an EMI expense unique by installment ID. Apply edits to pending entries explicitly and preserve paid history when a schedule changes.
- Track each supplier tax document once per recipient, supplier, document type, reference, and financial year where those fields are known. The operator can allocate its cost to multiple assets while the GST review sees one document. Flag a likely duplicate for review when key fields are missing.
- Confirm a document renewal and its validity records together. Multiple renewal versions and multiple active permits are valid. Calculate visibility using confirmed validity dates and whether a successor has taken effect.

[Supabase database and RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Upload and extraction

1. Create a draft for the selected vehicle and document type. Store the original in a private bucket with a stable path keyed by the record ID.
2. Read embedded PDF text page by page. Render image-only pages for browser OCR. Preserve page context. Use a layout-aware OCR pass for scanned repayment tables.
3. Ask an authenticated Edge Function to map relevant text into the selected template. Request field values and evidence. Keep an editable manual form available during extraction and when it fails.
4. Validate typed fields, date relationships, vehicle identity, totals, and document type. Use explicit labels such as policy period or fitness expiry as evidence for reminders. Capture purchase invoice and e-way bill records using their distinct templates.
5. Save operator-confirmed values and their source. A loan import checks count, dates, principal plus interest, paid status, and changes in outstanding balance where shown. Gaps and inconsistencies remain visible before activation.

The Drive review supplies real layout examples. Keep original private files, personal identifiers, bank details, and copied OCR output outside Git. Use synthetic fixtures for automated tests and the private source files for acceptance review.

## Access and scheduled work

- Fleet clients use a publishable key and existing Auth sessions. Restrict new tables and objects to the existing authorized operator. Enable row-level security and add explicit `authenticated` grants only on endpoints the clients need. Use invoker rights for views and functions where possible.
- Store originals in private Storage and use authenticated downloads or short-lived signed URLs. Keep AI credentials and notification secrets on the server.
- Use an authenticated Supabase job or Edge Function for due entries and outgoing reminders. Retry idempotently, record failures, and backfill missed future-dated schedule runs through their due dates. Treat notifications and expense generation as independent operations.
- In-app alerts are available immediately from confirmed dates. Enable one outside-app channel in the pilot. Web Push on iOS requires Home Screen installation and user permission. Record delivery attempts per expiry and channel.

[Supabase API grants](https://supabase.com/docs/guides/api/securing-your-api) · [Private Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals) · [Scheduled Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions) · [Web Push on iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)

## Reporting implementation

- Join invoices to their vehicle ledger before aggregating billed revenue. Include eligible issued statuses and exclude drafts and cancellations. Show an attribution gap if an invoice has missing or inconsistent vehicle data.
- For collected cash, start with invoice payment allocations and their payment dates. Attribute each allocation once. A split across vehicles uses normalized eligible billed shares and an estimate label. Keep unresolved amounts visible, including advances awaiting allocation.
- Calculate cash spent from confirmed payments, including operating disbursements, actual EMIs, and vehicle down payments or other direct purchase payments. A due or overdue installment has no cash payment until recorded. Retain negative cash remaining and show no-data states separately from true zeroes.
- For Billing GST, group by registration, tax period, and tax head. Use issued invoice snapshots and reported values to reconcile output GST when available. If legacy data only supports an estimate, label it as estimated. Keep candidate input tax, reviewed eligibility, credit claimed, credit utilized, and the filed payment as distinct values.

[GST portal GSTR-2B guide](https://tutorial.gst.gov.in/userguide/returns/FAQ_gstr2b.htm) · [GST portal GSTR-3B guide](https://tutorial.gst.gov.in/userguide/returns/Create_and_Submit_GSTR3B.htm)

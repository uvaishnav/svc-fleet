# SVC Fleet product requirements

## Purpose

Give the SVC operator one place to answer three questions for a vehicle or machine.

1. Which documents or payments need attention?
2. What have I spent on it, and when?
3. How much cash is left after its operating costs and EMIs?

The operator signs in with the existing Supabase account. SVC Billing supplies invoice and collection data through the shared vehicle ID. SVC Fleet is independently installable and works with the online shared backend.

## First-release screens

| Screen | Main tasks |
| --- | --- |
| **Home** | See missing and expiring documents, upcoming EMIs, and quick access to add an expense. |
| **Vehicles** | Find an active or archived vehicle, open its profile, or set up a new asset. |
| **Vehicle detail** | View identity, odometer or hour meter, documents and renewals, service history, expenses, and loans. |
| **Expenses** | Log a one-off expense, upload its bill, manage recurring schedules, or confirm a payment. |
| **Reports** | Review a month or financial year by vehicle or across the fleet. Show billed amounts, collections, cash expenses, EMIs, and cash remaining. |

## Vehicle profile

- Capture display name, asset type, make, model, manufacture year, registered owner where relevant, fuel type, engine number, engine model when available, and chassis or machine serial number.
- For a tipper, capture full registration, registration date where shown, vehicle class, body type, gross vehicle weight in kilograms, and odometer readings in kilometres.
- For an excavator, capture the machine serial and hour-meter readings. Capture actual road registration when one exists.
- Offer RC or dealer invoice prefill and manual correction. Flag a mismatched registration, chassis, serial, or engine number before accepting extracted changes to the profile.
- Allow partial profiles for existing assets. Pending road-vehicle onboarding requires verification of the full registration for the shared vehicle register.
- Display the latest confirmed meter reading and keep reading history. A service entry can add a reading and link the expense for the same work.

## Vehicle documents

### Initial checklist

| Applies to | Documents |
| --- | --- |
| Road-going tipper | RC and insurance. Add fitness for transport-registered vehicles, a goods carriage permit where applicable, and PUC where applicable. A separate permit authorisation has its own validity record. |
| Excavator | Capture equipment insurance and machine identity from the dealer invoice or another equipment record. Offer road documents when relevant to that machine. |
| Financed asset | Use the repayment schedule to enable automatic EMIs. Accept the agreement and lender tax invoices as supporting documents. |
| Asset purchase GST tracking | Link the dealer tax invoice and record its GST details for review. |
| Optional records | Road-tax receipts, e-way bills, warranty papers, lender letters, and historical service records. |

### Upload and renewal

Select the vehicle and document type, upload a PDF or photo, and review the suggested fields with the original visible. Accept manual input and edits in every form. Show the page and text that support a proposed expiry. Mark a document as **Needs review** when a date or vehicle identifier is unclear.

Each verified document type can have one or more active records when needed. Separate permits can coexist, and insurance can have separate third-party and own-damage periods. A future-dated renewal takes effect on its confirmed start date and the older file remains in history. A confirmed expiry drives **Due soon** and **Expired** in the app and, when enabled, a notification outside the app. A missing attachment leaves an incomplete checklist item. Allow an applicability reason on documents that a vehicle does not require.

## Expenses and loans

- **One-off expenses.** Select vehicle, date, category, and amount. Allow notes, supplier, payment status, and a PDF or photo. Start with fuel, driver pay, tyres, repairs, servicing, tolls, insurance, permit and fitness fees, road tax, financing, and other.
- **Recurring expenses.** Set amount, start date, frequency, due day or anchor date, and optional end date. The schedule creates due expense entries automatically. Allow pause, resume, and changes to future entries. Mark entries paid with an actual payment date and amount.
- **Loans.** Add lender, agreement reference, and a repayment schedule. Import individual installment dates and values, including principal, interest, and closing balance when shown. Review gaps and mismatches before activation. A confirmed schedule generates each EMI once on its due date. Confirm the bank debit to include it in cash spending.
- **GST tracking switch.** Keep attachments available in either state. With GST tracking enabled, capture supplier name and GSTIN, SVC recipient GSTIN, invoice reference and date, taxable amounts by rate, tax by head, and bill total. OCR can prefill these fields. Save incomplete tax details as **Needs review**. Support **Eligible**, **Ineligible**, and **Claimed** based on review and filing. [GST portal GSTR-2B guide](https://tutorial.gst.gov.in/userguide/returns/FAQ_gstr2b.htm)

## Reporting rules

| Measure | Definition |
| --- | --- |
| Billed before GST | Vehicle-attributed taxable invoice amount, grouped by billing month. Label quantity-invoice equal splits where relevant. |
| Cash collected | Actual Billing payment amounts allocated to invoices, grouped by payment date. Attribute a single-vehicle invoice directly and label any proportional multi-vehicle split as estimated. |
| Paid operating expenses | Confirmed operating disbursements, grouped by payment date. Preserve full cash amounts, including GST paid to suppliers. |
| Paid EMIs | Confirmed installment debits, grouped by actual payment date. |
| Paid capital outflows | Direct vehicle purchase payments and down payments, grouped by payment date. |
| Cash remaining | Cash collected less paid operating expenses, paid EMIs, and paid capital outflows, before company GST settlement. |
| Upcoming outflows | Scheduled and unpaid expenses or EMIs, grouped by due date. |

Keep unresolved or unallocated collections visible as their own amount. The fleet total must reconcile to the number shown for attributable vehicle cash. Keep vehicle purchases and loan disbursements identifiable as capital and funding movements. A financed purchase invoice can supply the purchase and GST record without generating a duplicate cash expense when installments are paid. Show any actual down payment separately.

### SVC Billing GST

Add a GSTIN and tax-period view in SVC Billing showing output GST, input GST captured, verified available credit, credit claimed or used where recorded, and estimated or filed amounts payable. It uses the same expense invoices captured in Fleet, plus relevant non-vehicle tax inputs entered in Billing. Keep GSTR-2B matching, review, and the GSTR-3B filing figures explicit. [GST portal GSTR-2B guide](https://tutorial.gst.gov.in/userguide/returns/FAQ_gstr2b.htm) · [GST portal GSTR-3B guide](https://tutorial.gst.gov.in/userguide/returns/Create_and_Submit_GSTR3B.htm)

## First pilot

1. Open the existing pilot records for the tippers and Hyundai excavator.
2. Upload a scanned insurance PDF, a permit or RC, and a fitness certificate or PUC. Confirm the extracted values, then test a renewal.
3. Import the Hyundai repayment schedule and reconcile the installment rows before activating it.
4. Log a repair with a bill and set up a recurring driver salary. Confirm a late payment and verify the cash view uses the actual date.
5. Reconcile the reports against the linked Billing receipts. Use a duplicate supplier invoice test to verify that input GST is counted once.

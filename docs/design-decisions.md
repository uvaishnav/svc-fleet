# Design decisions

## Standalone app and shared identity

- **SVC Fleet** is the product name and `svc-fleet` is the proposed GitHub name. Use a separate PWA frontend with the existing Supabase project and login.
- Extend the shared vehicle record through a one-to-one Fleet profile. The same vehicle ID connects Fleet expenses to Billing revenue. Keep Billing’s current identifier and status fields compatible with existing records.
- Treat the tipper and excavator as different asset kinds. The tipper’s main identifier is its verified registration. The excavator can use a verified machine serial. Use kilometres for a tipper and engine hours for an excavator. Keep the source and date with each reading.
- Show a new asset’s onboarding label during setup and create the shared road-vehicle record when its current RC or verified full registration is available.

## Document review and expiry

- Start with a template matched to the selected document type. Include an editable manual path. Use OCR suggestions to bring the operator directly to the fields that need confirmation.
- Use an explicit expiry or coverage period from the applicable document. The Hyundai e-way bill contains a validity date for transit. Store that under its document type. It produces no vehicle-renewal reminder.
- Store each renewal as a version. Carry expiry and effective start on the validity record. Keep multiple valid insurance covers and permits when they apply to the same vehicle.
- Default to in-app alerts at configurable lead times of 30, 7, and 1 day. Expose one outside-app channel during the pilot. The default lead times can change after the first renewal test.

## Expenses and repayment

- An automatically generated EMI or salary is due until the operator records the actual payment. A late payment belongs in the cash view for the month it was paid.
- Import the lender’s actual rows. Support a different first or final installment, uneven principal and interest, and revised schedules. Review existing debits and outstanding amounts before generating any historical entries.
- For a monthly expense scheduled on the 29th, 30th, or 31st, use the last valid date in short months and preserve the chosen day for later months. Keep past confirmed entries when editing or pausing a rule.
- Attach the original supplier bill regardless of the GST switch. Each invoice enters the GST review cycle once. Confirmed GST and cash spending have separate status and date fields.
- Keep one expense for service work that appears both in history and in financial reports. A financed purchase invoice can be recorded for asset value and GST review, while actual down payments and EMIs account for the corresponding cash outflows.

## Financial reporting

- Fleet’s lead metric is cash remaining before company GST settlement. Display billed revenue, attributed receipts, paid operating costs, paid EMIs, paid capital outflows, and scheduled outflows as separate figures.
- SVC Billing owns company-wide GST reporting and filing reconciliation. Fleet captures source invoices and their GST details at entry. The same record can be opened from both apps.
- A proportional receipt split across vehicles is an estimate. Surface unassigned receipts and missing attribution and keep report totals traceable to source entries.

## Delivery choices

- Pilot the document workflow on one tipper and a Hyundai excavator. Use a second tipper’s fitness and PUC files to test different validity layouts.
- Use the shared Supabase project’s single migration history. Keep Fleet-owned migrations in the Fleet repository. The Fleet application and product docs go in `svc-fleet`.
- Keep the first release focused on one existing operator. Use private storage, browser OCR first, and a server-side extraction function for structured suggestions.

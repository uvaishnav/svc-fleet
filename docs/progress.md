# Progress and implementation plan

## Current status

**Phase 1 implemented.** SVC Fleet has an installable PWA, password sign-in through the shared project, a vehicle register, a profile editor, new-vehicle onboarding, and meter history. The additive migration is applied to the shared Supabase project and the approved existing account is enrolled.

**Verification** The production build and local PostgreSQL tests passed for the operator gate, profile updates, atomic vehicle creation, duplicate registrations, and meter ordering. A live read verified one Fleet operator and the four existing active vehicles. The real-account sign-in and installation on a physical phone remain pilot acceptance checks.

**Next milestone** Phase 2 covers private files, document extraction, renewals, and reminders. The new tipper can enter the active shared register once its full registration is verified.

## Phase 1. Vehicle profiles and PWA foundation

**Deliver** Installable Fleet shell, existing-account sign-in, shared active vehicle list, read and edit profile, vehicle meter entry, and new-vehicle onboarding. Develop an additive profile migration and a protected write path for vehicle creation.

**Acceptance**

- Existing tippers and the Hyundai open using their existing vehicle IDs, including rows with incomplete Fleet profiles.
- Profile changes persist after reopening and the most recent confirmed odometer or hour-meter reading is shown.
- A new road vehicle requires a verified full registration. An equivalent existing registration opens for review and avoids duplicate rows.
- The existing SVC login works. Signed-out sessions cannot access private Fleet data. Existing Billing invoice and payment flows pass regression checks against the new schema.

## Phase 2. Documents, OCR, renewals, and reminders

**Deliver** Private PDF and photo upload, templates for RC, insurance, permit, fitness, PUC, purchase invoice, and equipment records. Add document review, versioned renewals, and in-app plus one opted-in outside-app reminder channel.

**Acceptance**

- Test at least one text PDF and one scanned PDF. An unclear field stays editable and can be completed manually.
- Confirm a date from the fitness or insurance document and see the correct in-app alert. Verify that the e-way bill does not trigger a renewal reminder.
- Two valid permits and insurance with two coverage periods are represented correctly. A future-dated renewal retains the old file and switches on the confirmed effective date.
- Confirm reminder delivery when the app is closed using the chosen channel and verify that retrying the job does not send a duplicate.

## Phase 3. Expenses, service, and recurring costs

**Deliver** Manual expenses with optional bills, service history linked to expenses, editable GST capture, and automatic entries for recurring expenses such as driver salary.

**Acceptance**

- Save a tyre or repair bill with GST enabled using OCR prefill and a manual correction. Save an expense with GST disabled and still attach a receipt.
- Warn on a duplicate supplier invoice and count it once in GST records even if multiple vehicles share its cost.
- Generate a monthly salary occurrence only once across retries. Verify the scheduled date in a short month and the paid date when a debit is late.
- A service with both an expense and meter reading appears once in cash spending and updates the vehicle’s service history.

## Phase 4. Loans and EMI automation

**Deliver** Document-based schedule import, editable installment review, activation, and tracking of due and paid EMIs.

**Acceptance**

- Review the real Hyundai schedule across both pages, including the first amount, last row, and missing or conflicting OCR values. Preserve principal and interest fields where supplied.
- Activating a schedule generates only the applicable unpaid obligations. Past installments and actual payments can be reconciled explicitly during setup.
- Retrying the job keeps one expense per installment. A revised schedule preserves paid installments and updates affected future rows.

## Phase 5. Vehicle and fleet cash reports

**Deliver** Monthly and financial-year views with billed revenue, collections, paid operating expenses, paid EMIs, paid capital outflows, scheduled outflows, and cash remaining.

**Acceptance**

- Match direct single-vehicle receipts against Billing and reconcile a multi-vehicle split down to the paise.
- Show unallocated advances and missing attribution distinctly. Exclude draft and cancelled invoices from billed performance.
- Verify cash reporting across months with a delayed customer receipt and a late EMI payment. Verify that financing a purchase avoids duplicate cash expense and leaves the down payment visible.

## Phase 6. SVC Billing GST view

**Deliver** GSTIN and tax-period reporting in SVC Billing, backed by the common supplier tax records created from Fleet and other relevant company documents. Add GSTR-2B matching and a place to record filed GSTR-3B values.

**Acceptance**

- Trace output GST to Billing invoices and input GST to one reviewed source bill per credit record.
- Keep captured, reviewed, claimed, and utilized amounts distinct. Reconcile a sample tax period by tax head and identify figures that are estimated.
- Verify the shared expense remains visible in Fleet and the invoice contributes to the company GST summary once.

## Pilot inputs

- Start with the available tipper and Hyundai documents. Use a current RC or verified full registration when adding a new road asset to Billing.
- Use one recent repairs or tyres tax invoice as an expense-specific acceptance sample when available.
- Decide the live reminder channel during Phase 2. Use the business’s actual GST statements for Phase 6 reconciliation.

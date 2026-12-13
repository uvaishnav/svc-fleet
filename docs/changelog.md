# Changelog

## 0.1.0 · Fleet foundation

- Added existing-account sign-in and a Fleet-only access check.
- Added the searchable vehicle register, profile forms, verified registration entry, and meter history.
- Added the installable PWA shell and the shared Supabase migration for profiles, readings, and operator membership.

## Project setup

### Added

- Initial SVC Fleet scope, document templates, and expense and repayment workflows.
- A shared Supabase architecture for vehicle profiles, file storage, and integrations with Billing.
- A phased build plan and acceptance checks for Fleet and the company GST view in SVC Billing.

### Verified

- Existing shared vehicle and Billing schema inspected read-only.
- 20 source PDFs inventoried. A real scanned repayment schedule was tested locally to ground the import and review design.

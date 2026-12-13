# SVC Fleet

SVC Fleet is a mobile-first PWA for vehicle and equipment records, document renewals, service history, expenses, and loan repayments. It will use the same Supabase project and SVC account as SVC Billing.

SVC Fleet records spending and shows cash remaining before company GST settlement, per vehicle and across the fleet. SVC Billing records invoices and collections and will show the company-wide GST position using the same database.

## Project documents

| File | What it covers |
| --- | --- |
| [PRD](PRD.md) | Product scope, screens, workflows, and reporting definitions |
| [Architecture](docs/architecture.md) | Shared database changes, storage, parsing, and integration |
| [Design decisions](docs/design-decisions.md) | Product and technical choices for the first release |
| [Progress and build phases](docs/progress.md) | Implementation order, dependencies, and acceptance checks |
| [Changelog](docs/changelog.md) | Changes delivered by date |

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

In your local environment file, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the shared project's API URL and publishable key. The existing Fleet operator can sign in with the same email and password they use for SVC Billing.

Run `npm run build` to type-check the app and generate the installable bundle in `dist/`. Run `npm run preview` to test the production service worker. The host serves the built files over HTTPS for installation outside localhost.

## Shared database

Fleet-owned SQL is in `supabase/migrations/`. Apply a new migration to the shared project once. The first migration adds vehicle profiles, meter history, and an operator allowlist. Supabase administrators manage membership using the existing Auth user ID. Keep memberships, credentials, and source documents outside the repository. See [Architecture](docs/architecture.md#repository-and-release-ownership).

The initial pilot uses an existing tipper and a Hyundai excavator, with a second tipper’s documents to exercise fitness and PUC reminders. A new tipper can enter the shared register when its full registration is verified.

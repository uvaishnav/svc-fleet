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

## Repository setup

**Product name** SVC Fleet  
**GitHub repository** `svc-fleet`  
**Runtime** A separately deployed React, TypeScript, and Vite PWA with Supabase Auth, Postgres, and Storage.

Place these files at the root of the new repository. The next development task is [Phase 1 in the build plan](docs/progress.md#phase-1-vehicle-profiles-and-pwa-foundation). Shared database migrations are maintained in this repository and use the hosted project’s single migration history. See [Architecture](docs/architecture.md#repository-and-release-ownership).

The initial pilot uses an existing tipper and a Hyundai excavator, with a second tipper’s documents to exercise fitness and PUC reminders. A new tipper can enter the shared register when its full registration is verified.

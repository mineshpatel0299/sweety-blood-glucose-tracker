# Sweety

A personal blood glucose journal built with React, Express and PostgreSQL. Record four daily check-ins, review your history, and compare daily, month-to-date and previous-month reports.

[Open the live app](https://sweety-blood-glucose-tracker-rust.vercel.app)

![Sweety dashboard](screenshots/dashboard-desktop.png)

## Run locally

Requirements: Node.js 22.12+ (Node 24 recommended), npm, and PostgreSQL 15+ or Docker Compose.

```sh
npm install
cp .env.example .env
# Start PostgreSQL; skip if you have an existing local database.
docker compose up -d db
npm run db:migrate
npm run db:seed
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to Express on port 4000; there is no separate frontend API URL to configure. Run the two processes separately with `npm run dev:server` and `npm run dev:client` if preferred.

The frontend stays on port 5173 to match `APP_ORIGIN`. If that port is occupied, use the running app at the address above or stop the earlier development server before starting another. Vite will report the port conflict instead of moving to a port that the API rejects.

**Demo:** `demo@sweety.app` / `SweetyDemo123!`. The seed creates the previous month and the current month through today, leaving two slots open today. It is repeatable and does not overwrite existing readings or reset existing passwords. Use demo credentials only in a local or demonstration environment.

Without Docker, create a PostgreSQL user/database and update `DATABASE_URL` in `.env`:

```sh
createuser --pwprompt sweety
createdb --owner=sweety sweety
```

Use the password you chose in the connection URL. Every configuration variable is documented in [.env.example](.env.example). Keep `.env` out of Git.

## Tests and build

```sh
npm test                  # Shared domain + React form tests; no database needed
npm run build             # Production frontend
npm run lint              # JavaScript and React hooks checks
npm run format:check      # Consistent source formatting
```

API integration tests run against **real PostgreSQL**, including concurrent inserts and cross-account access attempts. They skip when `TEST_DATABASE_URL` is unset. Create a dedicated test database first:

```sh
# With the supplied Docker Compose database:
docker compose exec db createdb -U sweety sweety_test
# Or with local PostgreSQL:
createdb --owner=sweety sweety_test
npm run test:integration
```

**The integration suite resets the test database's public schema.** The test URL must differ from `DATABASE_URL`, and its database name must end with `_test`. Never point it at valuable data.

For production, build the client, set `NODE_ENV=production`, set `APP_ORIGIN` to your HTTPS origin, and run `npm start`. Express serves `dist/` and the API from the same origin. Secure cookies require HTTPS. Set `TRUST_PROXY=true` only behind one trusted reverse proxy. Provision PostgreSQL separately and run the migration before starting. The included schema initializer is suitable for this first release; future schema changes should use versioned migrations.

## Deploy on Vercel

The repository includes `vercel.json` and a serverless Express entry at `api/index.js`. Vercel serves the React build from `dist/` and sends `/api/*` to the API function. Use the repository root as the Vercel project root.

Set `DATABASE_URL` as a sensitive **Production** environment variable using your pooled PostgreSQL URL with TLS. Set `APP_TIMEZONE=Asia/Kolkata`. Do not upload `.env`, test database settings, or credentials under a `VITE_` name. Initialize the database once with `npm run db:migrate`; seed only if you want the demo account.

`APP_ORIGIN` is optional on Vercel: the API trusts the project's production, branch and deployment domains supplied by Vercel. Set it to your HTTPS origin if you add a custom domain. Other Vercel projects and local origins are not automatically trusted. The API uses Secure cookies in this environment.

```sh
vercel link
vercel env add DATABASE_URL production --sensitive
vercel env add APP_TIMEZONE production
vercel --prod
```

The API reuses a small PostgreSQL pool with Vercel's connection lifecycle helper. Authentication rate limiting is per function instance; a larger public deployment should use a shared rate-limit store.

## Features

- Register, log in, reload an existing session, and log out.
- Bcrypt cost-12 password hashing; opaque, revocable sessions in HTTP-only cookies.
- Create, edit, and delete readings with shared UI/API validation and database constraints.
- Four daily slots with concurrent duplicate protection.
- Daily, month-to-date, and complete previous-month statistics, including empty states.
- Daily averages chart; paginated reading history.
- Responsive layouts, keyboard-accessible dialogs, explicit labels, loading states and retry feedback.
- Repeatable demo seed, PostgreSQL Compose setup, API integration and React form tests.

## Structure

```text
client/src/
  components/       UI components and reading form tests
  lib/              API requests and display formatting
  App.jsx           Session lifecycle and application entry
  Dashboard.jsx     Dashboard state and screen composition
  styles.css        Responsive visual system
server/src/
  config/           Environment validation
  db/               PostgreSQL pool and schema
  middleware/       HTTP errors and centralized handling
  routes/           HTTP endpoints and authentication boundary
  services/         Auth, readings and report behavior
  app.js            Injectable Express app factory
  index.js          Startup and graceful shutdown
  migrate.js        Initial schema setup
  seed.js           Repeatable demo data
server/test/        Domain and PostgreSQL API tests
shared/             Pure validation, slots and report date logic
screenshots/        Desktop, mobile and authentication screenshots
```

Routes translate HTTP requests/responses; services enforce application behavior; PostgreSQL owns persistence and invariants. SQL is parameterized. A repository wrapper is intentionally omitted while each service has only a handful of queries. For Neon, paste the supplied connection URL into the ignored `.env` as `DATABASE_URL`. Use `sslmode=verify-full` to explicitly request certificate verification; keep the dedicated local test URL separate.

No MongoDB is used: the assignment explicitly specifies PostgreSQL despite the MERN label.

## API

All paths are prefixed with `/api`. Authenticated endpoints derive the user from the session, never from a request body or URL. Errors return `{ message, errors? }`. A missing or expired session returns 401; missing or foreign-owned readings return 404.

| Method | Path                                        | Purpose                                         |
| ------ | ------------------------------------------- | ----------------------------------------------- |
| POST   | `/auth/register`                            | `{ name, email, password }`; creates a session  |
| POST   | `/auth/login`                               | `{ email, password }`; creates a session        |
| POST   | `/auth/logout`                              | Deletes current session and cookie              |
| GET    | `/auth/me`                                  | Current user and configured timezone            |
| GET    | `/readings?page=1&limit=20&date=2026-10-15` | Paginated readings; date filter optional        |
| POST   | `/readings`                                 | `{ date, slot, value }`                         |
| PUT    | `/readings/:id`                             | Replace date, slot and value                    |
| DELETE | `/readings/:id`                             | Delete an owned reading                         |
| GET    | `/reports?date=2026-10-15`                  | Daily, month-to-date and previous-month reports |
| GET    | `/health`                                   | Process liveness and timezone                   |

Slots: `fasting`, `after_breakfast`, `after_lunch`, `after_dinner`. Glucose is an integer from 40 to 600 mg/dl. Dates use `YYYY-MM-DD`. Page starts at 1, limit defaults to 20 and is capped at 100. Reports return `highest`, `lowest`, `average`, `count`, `from`, `to` and `readings` for each period. Empty statistics are `null`, with count 0. The UI displays averages with one decimal, including trailing zeroes.

## Notes

- “Today” follows `APP_TIMEZONE` (default Asia/Kolkata), not the database server or browser clock. Reading dates are calendar dates stored as PostgreSQL `DATE`; UTC arithmetic avoids daylight-saving changes in report boundaries.
- Monthly means the **entire previous month relative to the selected date**. Month-to-date ends on the selected date, inclusively. Selecting a historical date does not include later readings from that month.
- Four allowed slots and a unique `(user_id, date, slot)` constraint mathematically enforce a four-reading daily maximum. A fifth reading must duplicate a slot, so the API shows the specific duplicate-slot error. Updates exclude their own row naturally through the unique constraint.
- Whole numbers accept digit-only form strings or JSON integers. Blank, fractional, scientific notation strings, and out-of-range values are rejected. Bcrypt passwords have an explicit 72-byte maximum to avoid silent truncation.
- Report queries load at most two calendar months (at most 248 readings per user), then apply pure range/statistics helpers. This is simple and bounded for the assignment. Larger analytical workloads should aggregate in SQL.
- Sessions last seven days. Tokens are cryptographically random; only their SHA-256 digests are stored. Logout revokes the current token immediately. Strict SameSite cookies and mutation Origin checks protect the same-origin UI. There is no cross-origin credential sharing.
- The chart shows daily averages for days with readings; absent days are not recorded as zero. Colors distinguish time slots, not medical risk classifications.
- Fonts load from Google Fonts with system fallbacks. The interface works without external fonts. The login background is generated imagery stored locally with the app; the interface uses custom layouts.
- With more time: password recovery, email verification, account/session management, per-user timezones, optimistic concurrency for competing edits, versioned migrations, database backup/restore procedures, and a full end-to-end regression suite. Redis and background jobs would add operational cost without improving these small bounded queries.
- The health endpoint is liveness only; deployment readiness should additionally check PostgreSQL. This is an assignment implementation, with no clinical decision logic.

A GitHub Actions workflow runs formatting, lint, tests against PostgreSQL, and the production build on pushes and pull requests. For a local Chrome smoke test, keep `npm run dev` running, seed the demo, install Google Chrome, then run `npm run test:browser`. This creates a disposable sample account and refreshes screenshots.

## Repository

[mineshpatel0299/sweety-blood-glucose-tracker](https://github.com/mineshpatel0299/sweety-blood-glucose-tracker)

The database connection is configured locally and excluded from Git. New clones must supply their own `.env`.

# FM Builders

Responsive construction website and private administration system for FM Builders, Kumbakonam. The app runs on Next.js with Neon PostgreSQL for records and Cloudflare R2 for uploaded images and resumes.

## Run locally

Requires Node.js 22.14 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 for the public pages. Without a database, the site shows the brochure-backed content, optional modules remain hidden, and online enquiries and estimates display their availability states.

To try the authenticated workflows, connect an isolated development Neon database, copy .env.example to .env.local, and set APP_ORIGIN, DATABASE_URL and DIRECT_DATABASE_URL. Run the migrations, then set OWNER_EMAIL and a unique OWNER_PASSWORD through a temporary environment and run the one-time bootstrap. Remove the bootstrap password before starting the server.

```sh
npm run db:migrate
npm run admin:bootstrap
npm run dev
```

Open /admin/login. See [Owner guide](docs/OWNER_GUIDE.md) for creating content and publishing rates. For a loopback-only synthetic preview, build and run `npm run preview:fixture`. Open http://127.0.0.1:3210/admin/login with `owner@example.test` and `local-fixture-only-previously-unused`. The database resets when the preview process stops. Use fictional submissions only.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The default end-to-end run starts a disposable PostgreSQL test harness on loopback and does not send notifications. The CI workflow uses PostgreSQL 17. Test fixtures, including fictional package names and rates, are confined to test code and the isolated fixture database.

- [Implementation status and evidence](docs/IMPLEMENTATION_STATUS.md)
- [Architecture decisions](docs/DECISIONS.md)
- [Publication approvals](docs/CONTENT_APPROVALS.md)
- [Deployment and operations](docs/DEPLOYMENT.md)
- [Security](docs/SECURITY.md)
- [Reference audit](docs/REFERENCE_AUDIT.md)

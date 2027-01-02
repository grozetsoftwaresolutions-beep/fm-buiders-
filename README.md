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

## Cloudflare Workers preview

The vinext target deploys to a separate Worker named `fm-builders-workers-preview`.
Use Node.js 24.22 or later in the 24.x release line for the Cloudflare CLI.
Run `npm run build:vinext` and `npm run start:vinext` to test the Worker locally.

To publish it, authenticate with `npx cf auth login` and enable a `workers.dev`
subdomain in the Cloudflare account. Create an ignored `.dev.vars` file with the
preview Worker's exact HTTPS `APP_ORIGIN` and a pooled `DATABASE_URL` from an
isolated Neon branch. Apply the existing migrations to that branch if needed.
Build with `npm run build:vinext` and upload with
`npx cf deploy --prebuilt --secrets-file .dev.vars`.

For a Git-connected Workers preview, use the settings below in Cloudflare Workers
Builds. Connect the preview Worker to the branch containing the vinext setup.

| Setting | Value |
| --- | --- |
| Root directory | `/` |
| Build command | `npm run build:vinext` |
| Deploy command | `npx cf deploy --prebuilt` |
| Build variable | `NODE_VERSION=24.22.0` |

Set `APP_ORIGIN` and `DATABASE_URL` under the preview Worker's **Variables and
Secrets**. The existing Wrangler command in the Docker deployment still targets
Cloudflare Containers.

Check the deployed Worker on the Free plan before directing production traffic
to it. Test the public pages, admin sign-in and PDF estimates under the CPU limit.
For media tests, configure isolated R2 storage and a reachable ClamAV service.
The Worker uses the Cloudflare Images binding for image uploads and report logos.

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


fmadmin@gmail.com
fmbuilders@admin


local host :admin@fmbuilders.in

FmB#DmzAa8UL26!

Turning Your Vision Into Reality
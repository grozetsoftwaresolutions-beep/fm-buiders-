# Deployment and operations

## Local, staging and production

Use Node.js 22.14 or later. Install with `npm ci`, verify with the commands in the root README, and generate the Node standalone build with `npm run build`. Deploy only to an approved Node host that supports persistent network access to Neon, Cloudflare R2 and the configured private scanner service. The build traces native libraries for the build platform. Package the static folders into the standalone directory with the repository helper. Build on the same OS and architecture used for hosting.

```sh
node scripts/standalone.mjs
HOSTNAME=0.0.0.0 PORT=3000 node .next/standalone/server.js
```

Create separate Neon environments or isolated branches. Set a pooled TLS runtime `DATABASE_URL` for the restricted role and a separate direct `DIRECT_DATABASE_URL` for migrations. Keep the direct credential in the migration job. Run `npm run db:migrate` before a compatible application release and apply [the runtime grants](../ops/runtime-grants.sql). Use the bootstrap command once for the owner.

Set `APP_ORIGIN` to the exact HTTPS origin in staging and production. Keep `PUBLIC_INDEXING=false` until release approval. Strip incoming `X-Real-IP` at the ingress, set it from the trusted client address, and prevent direct access to the origin. The application uses a shared rate limit if the header is absent.

## Media

Create two private R2 buckets and issue separate scoped keys. Set the bucket names, keys and R2 API endpoint through the host’s secret store. The server proxies uploads and downloads, so client upload CORS is unnecessary. Restrict ClamAV to a private network and set the scanner’s stream limit above 10 MB. Verify scan failures are closed. Publish only approved raster variants. Configure lifecycle for abandoned objects using the retention plan. Never apply a blanket expiry to the retained resumes prefix without aligning it to the approved retention period.

## Scheduled maintenance

Send an authenticated server-to-server POST to `/api/maintenance` from the host scheduler using `Authorization: Bearer <JOB_SECRET>`. Use a randomly generated, high-entropy secret of at least 32 characters. Schedule frequently for the notification outbox. Enable the notification provider only after recipient and sender approval. Test against authorized sandbox addresses. The event payload includes an authenticated admin link and excludes customer fields. Monitor failed notices, repeated errors, queue age, R2 storage size and scan availability.

Configure approved lead and application retention with `RETENTION_DAYS_LEADS` and `RETENTION_DAYS_APPLICATIONS`. Archived records past the approved window are removed by maintenance. Inactive sessions, expired invites, expired anonymous estimates, and abandoned uploads are cleaned independently. Keep backups on a reviewed policy.

## Release and recovery

Test the public routes and approval gates, owner login and role denials, rate publication, enquiry persistence and retry, PDF, real R2 round-trip and rejected files, plus actual notification and retention jobs in staging. Verify HTTPS, cookies, proxy headers, noindex and route behavior. Enable live intake after approved privacy text, settings, recipient and retention are in place. Enable indexing after approving the canonical domain and content.

Run `npm run release:check` with approved staging configuration to verify required inputs and recorded approvals. Before release, restore an isolated Neon backup and validate row counts, permissions, test records and an application smoke test. Maintain an R2 object inventory with checksums and test a restore to an isolated bucket. Roll back to the previous compatible application revision. For database issues, preserve writes and use a forward fix or an approved, tested restore. Configure uptime and error notifications and name an incident contact.

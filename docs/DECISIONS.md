# Architecture decisions

| Decision | Implementation |
| --- | --- |
| Keep the requested stack | Next.js App Router on Node.js, strict TypeScript, Neon PostgreSQL via Postgres.js, and the AWS S3 API for Cloudflare R2. Parameterized tagged SQL and checked SQL migrations keep transactions and grants explicit. |
| Use a Node.js runtime | Argon2, Sharp, and the ClamAV TCP client use Node functionality. Node standalone is the documented deployment target. |
| Keep CMS drafts and publication separate | A typed content row holds a private draft and an independent public snapshot. The database records edits and preserves revisions. Public requests only read published snapshots. Revalidation occurs naturally on the next dynamic request. |
| Model an approved catalog as a versioned aggregate | Tiers, rules and comparison rows are scoped to one immutable version. An effective timestamp selects the current version. A newer version supersedes an open-ended prior version. Closed intervals cannot overlap. Suspending a version removes the current price without reviving the previous one. |
| Preserve exact financial history | Area uses hundredths of square feet and money uses integer paise. BigInt calculations round half-up. Anonymous estimates are stored for a 24-hour access window. A customer-submitted enquiry links an immutable snapshot retained with that enquiry. |
| Use bounded server uploads | Image uploads pass format validation, scanning, orientation, metadata removal and WebP conversion before approval. Separate R2 credentials protect private resume storage. Public images are streamed by a publication-aware server route. |
| Scope admin identities | One bootstrapped owner, invite-only staff, Argon2id password verification, database-backed opaque sessions, and server-side authorization for each permission. |
| Isolate QA | PGlite on an ephemeral local database exercises the SQL protocol. CI targets an isolated PostgreSQL 17 service. The site contains no seeded public examples or rates. |

Primary references are [Next.js Node deployments](https://nextjs.org/docs/app/getting-started/deploying), [Neon connection pooling](https://neon.com/docs/connect/connection-pooling), and [Cloudflare R2 S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).

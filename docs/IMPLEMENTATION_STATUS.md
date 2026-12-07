# FM Builders implementation status

## Local delivery status

The repository contains the public site, owner workspace, database migrations, fixture-backed test harness, deployment instructions and release preflight. The public preview uses brochure-derived copy and labeled architectural illustrations. Its default catalog contains no prices or fictional portfolios, and optional offerings start disabled.

| Phase | Status | Evidence |
| --- | --- | --- |
| 1. Foundation | Implemented | Strict TypeScript, Next.js App Router, route map, responsive shell and CI workflow. |
| 2. Marketing | Implemented locally | Home, About, service pages, pricing, projects, journal, careers, contact, service areas and legal routes. |
| 3. Admin and Neon | Implemented locally | SQL migrations, owner bootstrap, staff invitations, sessions and revocation, draft/published CMS with audit and content aliases. Live Neon verification pending. |
| 4. Media and portfolio | Code ready for staging | Cloudflare R2 server upload and retrieval, scanning, responsive variants, publication-aware delivery and retention cleanup. Live R2, ClamAV and client media pending. |
| 5. Enquiries | Verified locally | Durable lead and outbox creation, retried submission, private record and notes, permissions, mock notification failure and recovery. Approved live provider and recipient pending. |
| 6. Rates and estimates | Verified locally | Versioned pricing and calculator, exact paise arithmetic, comparison, draft preview, publication, stale version rejection, protected A4 PDF. Rates and terms pending approval. |
| 7. Careers and conditional offerings | Code ready for staging | Managed roles, closing dates, private application/resume path, and disabled-by-default commercial, JV and referral. Real job and upload integration pending. |
| 8. Release | Blocked on launch inputs | Preflight, operator and owner guides are present. Hosted smoke, verified backups/restores, monitoring and approvals require authorized infrastructure. |

## Release checks

The release decision remains pending until the operator completes the hosted checks and client supplies the approved content.

| Release criterion | Result | Evidence or remaining check |
| --- | --- | --- |
| Public routes, CTAs and optional gates | PASS locally | Browser suite uses the production build. |
| FM logo and founder portrait | PASS locally | Web logo traced from the supplied cover. Founder portrait restored from the brochure. Published company media can override both. |
| Brochure, founder and aftercare review | PASS for brochure copy | Experience and aftercare are attributed to the supplied brochure. The About page dates historical roles. Project-specific support terms still require confirmation. |
| Responsive navigation and calculator | PASS locally | Chromium layout, drawer keyboard and estimate workflow. Cross-browser and real device testing pending. |
| Project imagery and testimonials | BLOCKED | Permissioned client records pending. CMS publication is gated. |
| Service accuracy and legal text | BLOCKED | Local engineer and legal review pending. |
| Approved pricing and shared catalog | PASS locally / BLOCKED for live rates | Pricing and calculator read the same effective version. Final scope, rates and terms await approval. |
| Exact estimates and PDF | PASS locally | Calculator rules, paise reconciliation, stale version, original snapshot, PDF load and token denial tested. |
| Enquiry details and access | PASS locally | Persisted name, phone, locality, notes and original rate/version. Unauthorized export denied. |
| Editable company details | PASS locally | Owner published a fictional phone and verified the public contact update without rebuild. |
| Draft and publish rates | PASS locally | Fictional 1,000 sq.ft estimate moved from ₹20,00,000 to ₹22,00,000 only after publication. The first snapshot retained ₹20,00,000. |
| Atomic leads, notification retry and recipient | PASS locally / BLOCKED for live delivery | Idempotency and database outbox recovery tested with a mock sender. Approved provider and delivery smoke pending. |
| Blog, applications and file privacy | PASS for blog / BLOCKED for live file workflow | Draft suppression, publication, search and redirects exercised. Scanner and R2 application test need staging. |
| Admin roles and audit | PASS locally | Owner authentication, staff invitation and role denials tested through production build. MFA is an ingress dependency. |
| Neon roles and restore | BLOCKED | Migrations applied to isolated PostgreSQL test engine. Real Neon role, grants, persistence and restore need credentials. |
| R2 permissions and lifecycle | BLOCKED | Upload handler, scanner integration and cleanup code available. Bucket permissions and lifecycle need a staging smoke test. |
| Security headers, abuse and dependencies | PASS for measured local checks | Origin checks, role denials, private PDF token, body limits, validation, and patched dependencies. Hosted review pending. |
| Privacy, retention and consent | BLOCKED | Versioned intake and cleanup tested locally. Reviewed text, retention and contact needed. |
| SEO controls | PASS locally | Staging robots, draft and disabled-route behavior. Canonical-domain issuance and Search Console pending. |
| Accessibility and performance | Partial | Local axe, keyboard and representative viewport tests. Manual assistive technology and hosted metrics pending. |
| Strict TypeScript, lint, tests and build | PASS locally | See test evidence. |
| Owner handover and operations | BLOCKED for live operations | Guides supplied. Owner training, backup restore, monitoring and sign-off require authorized services. |

## Scope and implementation choices

- The server uses parameterized Postgres.js and SQL migrations. Content and rate catalogs use schema-validated versioned snapshots. Stable record associations and workflow state live in relational tables.
- Partial implementation areas include separately isolated upload/provider verification, administered MFA and account recovery, and an advanced JSON editor for comparison cells, phase shares and catalogue-specific overrides. Optional features that require a client decision include PDF lead gating, financing, material coefficients, commercial terms and social/video embeds.
- Estimate links use a hashed bearer token presented through an authenticated-by-possession POST body. Private downloads use direct server streaming. Media files use responsive R2-derived variants. The retained admin estimate snapshot contains no customer fields.
- Deployment remains pending approval. Verification used fictional enquiries and a mock sender in an isolated environment.

## Test evidence

Verified 3 December 2026 on Windows with Node 22.14.0, npm 10.9.2, Next.js 16.5.0, React 19.3.1, TypeScript 5.9.3, Postgres.js 3.4.10, PGlite 0.6.1, Sharp 0.35.6, Vitest 5.1.2 and Playwright 1.65.2. Exact direct and transitive dependencies are pinned by the lockfile.

| Check | Observed result |
| --- | --- |
| `npm run lint` | Pass. |
| `npm run typecheck` | Pass with strict TypeScript. |
| `npm test` | 19 Vitest checks across calculation, validation, PDF, and PostgreSQL enquiry/outbox/retention integration. All passed. |
| `npm run build` | Production build completed. The standalone native Sharp dependency loaded successfully. |
| `npm run test:e2e` | 6 Chromium tests passed against the standalone build with an isolated PostgreSQL wire-protocol fixture. Checked route gates, quote form, responsive layout at nine widths, mobile keyboard navigation, rate publish and stale version handling, historical snapshot, role permissions, PDF, company settings, and CMS publish/search/redirect. |
| Automated accessibility | No violations in the axe WCAG A/AA smoke checks for home and contact. Manual screen reader, touch and cross-browser review remain pending. |
| Mobile lab measurement | LCP 2.116 s and CLS 0.03975 at 412 by 839 px using Chromium 158.0.8127.91, simulated 1.6 Mbps down, 750 kbps up, 150 ms latency and 4x CPU slowdown. Local environment. Field INP and Lighthouse scores remain unmeasured. |
| PDF render | Opened the generated one-page A4 fixture with PDF.js, rendered it at 145%, and checked readable type, rate version/effective date, the original INR 20,00,000 amount and page footer. |
| `npm audit --audit-level=high` | Zero known advisories reported in the checked lockfile. The first audit identified an issue in Sharp 0.34, resolved by updating to 0.35.6. |
| `npm run release:check` | Expected blocked result without approved HTTPS origin, Neon connection, R2/ClamAV, notification credentials and reviewed retention periods. |

Evidence in the local workspace includes [desktop home](../artifacts/home-desktop.png), [mobile home](../artifacts/home-mobile.png), [calculator](../artifacts/calculator-desktop.png), [owner's enquiry view](../artifacts/admin-enquiry.png), [mobile rate manager](../artifacts/admin-rates-mobile.png), [rendered estimate fixture](../artifacts/estimate-fixture-1.png) and [mobile measurement inputs](../artifacts/home-performance.json). The artifacts directory is ignored for source control. The [reference audit](REFERENCE_AUDIT.md) records the reference site's browser-verification block at both requested viewport widths.

The checked-in CI configuration targets PostgreSQL 17 and has not been run by a hosted CI service. The live Neon grants and restore, real R2 and ClamAV round-trip, provider delivery, hosted runtime and availability remain production acceptance items.

## Brochure design update

The header and footer use the traced artwork from the brochure cover. The About page uses an AI-assisted portrait restoration from page 3 and records the founder's career, organisations and historical roles. The site incorporates the brochure's services, mission, vision and aftercare wording.

The home hero uses a full-width landscape image at desktop sizes and separate portrait artwork on mobile. The home page adds three construction images below the hero. Each interior public page includes a construction gallery with three scenes selected for its subject. Generated scenes are labeled as illustrations. Published CMS logos, founder portraits and desktop home media can still override their bundled counterparts.

The production build, lint, 19 Vitest checks and 7 Chromium checks passed. Browser checks verify responsive image selection, logo loading, three construction images, founder details and public routes. The mobile lab run recorded LCP of 2.54 s and CLS of 0.036.

[Desktop homepage](../artifacts/home-desktop.png) · [Mobile homepage](../artifacts/home-mobile.png) · [Desktop About page](../artifacts/about-desktop.png) · [Mobile About page](../artifacts/about-mobile.png)

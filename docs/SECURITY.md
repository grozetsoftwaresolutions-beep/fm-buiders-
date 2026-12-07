# Security model

| Boundary | Control |
| --- | --- |
| Browser to application | Strict same-origin writes, bounded request reads, validated input, HTML escaping, per-request script nonce, restricted CSP, and staging noindex. No client access to database or R2 credentials. |
| Admin identity | Low-privilege staff roles, single owner, Argon2 password hashing, high-entropy hashed invite/session tokens, expiring sessions, and revocation. Login uses durable source and identity limits. The app requires HTTPS cookies on an HTTPS origin. |
| Customer and applicant data | Roles enforced before reads, mutations, export and resume download. Requests and private responses use no-store. CSV prefixes are neutralized. Notifications carry an authenticated link and exclude contact details. |
| Public data | Publication snapshots and feature gates protect drafts. Public media must be approved and attached to published content. Rate changes are serialized by family. |
| File handling | Bounded uploads, magic-byte checks, fail-closed scanning, safe decode/re-encode, opaque keys, isolated credentials, and authenticated attachment-only resume delivery. SVG and Office files are not accepted. |
| Availability and durability | Database-backed throttling, idempotent lead receipt, transactional outbox, send leases, backoff, dead letter state, and periodic cleanup. |
| Audit and secrets | Append-only audit grants for the runtime role. The API returns generic failures with a reference and logs the reference plus error type/code. Secrets live in the deployment secret store. |

The internal invite workflow requires delivering a one-time code by a verified private channel. The implementation does not offer self-service recovery or MFA. Protect the production admin entry point with a host identity/access layer that supports MFA before launch. Do not expose the scanner publicly. Use approved retention and privacy incident triage before enabling intake.

Pre-release evidence still needed includes live Neon TLS/role grants/restore, actual R2 upload and private retrieval, scanner and object lifecycle, provider-approved notification, MFA and recovery operational drill, human screen reader verification and a hosted security review.

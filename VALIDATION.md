# Validation and remaining scope — 5 December 2026

## Latest marketplace upgrade
- Source baseline: mobile navigation edition. All 139 TypeScript/TSX files parsed without syntax errors; 17 standalone tests passed including commission math and CSV escaping, plus CSS/JavaScript syntax checks. See CHECK_RESULTS.txt. Full dependency-based checks remain blocked by npm DNS.
- Added optional creator relationships, verified account assignment, scoped creator dashboard, catalogue links, checkout-time commission snapshots, referral consent/attribution, admin CSV, guest ticket QR page, and manual fulfilment updates. Provider verification, webhook handler, reconciliation and scheduled function files are byte-for-byte unchanged from the mobile baseline. The reservation helper now returns commercial catalogue fields; checkout stores attribution in the existing transaction.
- New fields must exist before deployment; apply `prisma/marketplace-additive.sql` after `commercial-additive.sql` in staging first. No new env vars or packages. No production DB, credentials or deployments modified.
- No automatic creator payouts, regulated payment splitting, full ledger, refund execution, multi-organisation roles, ticket tiers or live courier integration. Reports are not settlement balances. Delivery quotes are separate and do not change the paid total. No live browser, concurrency or payment tests were run; no speed claims.
- The earlier scope record below describes the baseline. References there to guest QR and delivery quote workflows as pending are superseded by the new manual workflow.

## Earlier commercial baseline (historical)

## Executed in packaging environment
- Inspected the reviewed archive and original baseline schema.
- TypeScript parser: all source files parsed, no syntax diagnostics (final count in `CHECK_RESULTS.txt`). This is NOT type checking or a production build.
- Standalone tests: 13/13 passed after transpiling dependency-free files with globally installed TypeScript. Payment HMAC, status/amount/currency, redirect safety, simulated inventory holds, price change, TOTP RFC vector, same-origin checks and mocked Redis response/outage. The fake inventory test does not prove database isolation under concurrency.
- JS syntax checks of Netlify scheduled handler, Next config and service worker. ZIP integrity checked.
- npm install --package-lock-only attempted; npm registry DNS returned EAI_AGAIN. No lockfile was manufactured. `npm ci`, full `npm test` (including Zod-dependent delivery tests), `npx prisma validate`, `npm run lint`, `npm run build`, npm audit and database/browser/provider tests NOT run.

## Implemented (source, not live-certified)
- Stage 0: Netlify automatic OpenNext, removed vercel.json, 10-minute scheduled function, npm ci workflow, server Sentry SDK hooks, schema/config health route. Actual lockfile missing; must generate locally.
- Stage 1: atomic exact sliding-window Redis REST limiter, production fail-closed, Turnstile login/booking/RSVP, same-origin admin and public mutations (provider callbacks/webhook exempt), encrypted TOTP per admin with replay counter, 30-minute admin sessions, attempt/outcome audit, CSP nonce + HSTS/COOP/CORP, confirmation-link RSVP. Audit outcome follows write and is not transactional on every mutation; attempts are retained even if outcome log fails. CSP and provider flows require browser verification.
- Stage 2: transactional receipt and ticket issue in payment transaction, Resend queued retry, failure/review and fulfilment notifications, random ticket code per ticket, QR generation for signed-in account, online door check-in with native BarcodeDetector/manual fallback, logical 15-minute stock holds and serializable order creation, paid settlement respects other holds, guest reference/email lookup, CSV export, delivery/refund information, MWK copy. Holds expire by query time, no stock restoration needed; late payments remain reconcilable, may require PAID_REVIEW. Existing historical paid tickets are not backfilled. QR codes for guest orders are sent as text codes by email, not QR attachments. Refund execution, delivery quote workflow, full order-filter/PAID_REVIEW resolution UI and full terms approved by the business are still pending.
- Stage 3: Spotify click-to-load player for supported existing links, upcoming/past events, calendar export and map link, reading time, article scheduling read filter (no scheduling UI), basic confirmed sales/tickets/product reports and real social-link settings. Artist follow/notifications, full discography/press kit, additional music providers, event tiers/waitlist/share cards, editorial tags/authors/editor, artist submission and newsletter consent/unsubscribe, conversion analytics remain pending.
- Stage 4: next/image on common public catalogue and cart surfaces with fallback for other allowed existing HTTPS URLs, AVIF/WebP config, cached editorial/artist reads and tag invalidation; current stock remains uncached. Nonce CSP requires dynamic HTML, so full HTML ISR is not implemented. Admin/upload previews and private QR keep native images. Upload compression/responsive storage variants, self-hosted fonts, full bundle audit, offline editorial/ticket wallet remain pending. No benchmark results exist.
- Stage 5: metadataBase, detail metadata/canonical/social images, JSON-LD, sitemap/robots, reduced motion/focus, upcoming home events, CAT dates, footer links, existing error pages. Dynamic OG generation, full WCAG audit, all accessibility and loading skeleton improvements remain pending. Policy text is draft; business/legal review required.
- Stage 6: unit tests and CI gates, backup/migration and incident runbook, privacy text. Full integration/Playwright suite, data retention automation, independent accessibility/security/performance audits pending.

## Risks and decisions
- Do not claim commercial readiness until build/integration gates pass. New dependencies (@sentry/nextjs, qrcode) are declared but not installed in this environment. Check resolved versions and advisories locally.
- Production Redis/Turnstile fail closed; configure before deployment. Existing admin passwords preserved, but admin MFA enrolment is compulsory and old admin sessions invalid. Never disable MFA to bypass setup.
- Free plans are capacity-limited; Resend public sender verification may require an existing domain. Netlify scheduled functions use credits; monitor quotas, alert on failed jobs.
- Offline ticket admission deliberately not implemented because multiple offline scanners cannot guarantee single entry. Browser scanner support varies; manual code fallback works online.
- Provider verification and HMAC unchanged at core; reconciliation extended with holds/tickets/outbox. Race and late-payment behaviour must be tested with a real isolated PostgreSQL DB. Test payments must never touch production stock. Disable new payments if an issue arises, keep reconciliation working.
- Health endpoint checks schema and configuration presence, not service connectivity for all providers.
- No live database, GitHub remote, Netlify deployment, Google, Redis, Resend, Sentry or PayChangu account changed.

## Official branding update (7 December 2026)

Changed TS/TSX files were syntax-parsed with TypeScript; the service worker passed `node --check`. Brand asset sizes, dimensions, transparency and manifest references were checked. Full dependency-based type checking, production build and browser/device validation were not run. Earlier validation results describe the preceding marketplace release, not a new execution of its test suite.

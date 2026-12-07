# Source changes relative to reviewed ZIP

Full source for each changed file is included. Do not blindly overlay a newer GitHub main.

## Added
- `RUNBOOK.md`
- `app/(site)/account/tickets/page.tsx`
- `app/(site)/admin/check-in/page.tsx`
- `app/(site)/admin/reports/page.tsx`
- `app/(site)/order/lookup/page.tsx`
- `app/(site)/rsvp/confirm/page.tsx`
- `app/api/admin/check-in/route.ts`
- `app/api/admin/orders/export/route.ts`
- `app/api/events/[slug]/calendar/route.ts`
- `app/api/orders/lookup/route.ts`
- `app/api/rsvp/confirm/route.ts`
- `app/policies/page.tsx`
- `app/robots.ts`
- `app/sitemap.ts`
- `components/door-check.tsx`
- `components/karma-image.tsx`
- `components/music-player.tsx`
- `components/structured-data.tsx`
- `components/turnstile.tsx`
- `instrumentation.ts`
- `lib/admin-guard.ts`
- `lib/mail.ts`
- `lib/order-access.ts`
- `lib/reservations.ts`
- `lib/rsvp-confirm.ts`
- `lib/tickets.ts`
- `lib/totp-core.ts`
- `lib/totp.ts`
- `lib/turnstile.ts`
- `middleware.ts`
- `prisma/commercial-additive.sql`
- `scripts/enrol-admin.ts`
- `sentry.edge.config.ts`
- `sentry.server.config.ts`
- `tests/reservations.test.ts`
- `tests/security.test.ts`

## Modified
- `.env.example`
- `.github/workflows/ci.yml`
- `DEPLOYMENT_CHECKLIST.md`
- `PERFORMANCE.md`
- `README.md`
- `START_HERE.md`
- `VALIDATION.md`
- `app/(site)/account/page.tsx`
- `app/(site)/admin/deliveries/page.tsx`
- `app/(site)/admin/page.tsx`
- `app/(site)/artists/[slug]/page.tsx`
- `app/(site)/artists/page.tsx`
- `app/(site)/cart/page.tsx`
- `app/(site)/checkout/page.tsx`
- `app/(site)/culture/[slug]/page.tsx`
- `app/(site)/events/[slug]/page.tsx`
- `app/(site)/events/page.tsx`
- `app/(site)/register/page.tsx`
- `app/(site)/shop/[slug]/page.tsx`
- `app/(site)/shop/page.tsx`
- `app/(site)/studio/page.tsx`
- `app/api/admin/[resource]/[id]/route.ts`
- `app/api/admin/[resource]/route.ts`
- `app/api/admin/appearance/route.ts`
- `app/api/admin/bookings/[id]/route.ts`
- `app/api/admin/orders/[id]/route.ts`
- `app/api/admin/overview/route.ts`
- `app/api/admin/upload/route.ts`
- `app/api/auth/login/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/auth/register/route.ts`
- `app/api/bookings/route.ts`
- `app/api/cart/route.ts`
- `app/api/checkout/route.ts`
- `app/api/cron/reconcile/route.ts`
- `app/api/health/route.ts`
- `app/api/orders/[reference]/route.ts`
- `app/api/paychangu/callback/route.ts`
- `app/api/payment/verify/route.ts`
- `app/api/rsvp/route.ts`
- `app/globals.css`
- `app/layout.tsx`
- `app/page.tsx`
- `app/privacy/page.tsx`
- `components/auth-form.tsx`
- `components/booking-form.tsx`
- `components/cart-page.tsx`
- `components/checkout-form.tsx`
- `components/footer.tsx`
- `components/order-status.tsx`
- `components/product-gallery.tsx`
- `components/rsvp-form.tsx`
- `components/ui.tsx`
- `lib/auth.ts`
- `lib/catalog.ts`
- `lib/format.ts`
- `lib/limits.ts`
- `lib/origin.ts`
- `lib/paychangu.ts`
- `lib/schemas.ts`
- `netlify/functions/reconcile.mjs`
- `next.config.mjs`
- `package.json`
- `prisma/lock-down-data-api.sql`
- `prisma/schema.prisma`
- `public/sw.js`
- `tests/payment.test.ts`

## Removed (manually delete in existing clone)
- `vercel.json`


## Mobile bottom navigation update
- `components/header.tsx`: five fixed mobile tabs, active route indicators, retained shopping bag and desktop navigation.
- `app/globals.css`: responsive bottom bar, safe-area spacing, mobile hit targets and Discover styles.
- `app/(site)/discover/page.tsx`: lightweight hub for existing Artists, Culture and Studio routes.
- `app/sitemap.ts`: register Discover.
- No dependency, environment, database, checkout, payment or auth changes in this update.
- TypeScript syntax parsing and CSS parsing passed; dependency-based build and visual/device testing not performed.

## Creator marketplace and logistics upgrade (relative to Mobile Navigation ZIP)

New files:
- `MARKETPLACE_GUIDE.md`
- `app/(site)/account/creator/page.tsx`
- `app/(site)/admin/creators/page.tsx`
- `app/(site)/order/tickets/page.tsx`
- `app/(site)/r/[slug]/page.tsx`
- `app/api/admin/creators/export/route.ts`
- `app/api/admin/creators/route.ts`
- `app/api/admin/orders/[id]/fulfilment/route.ts`
- `app/api/referral/route.ts`
- `components/creator-admin-form.tsx`
- `components/fulfilment-form.tsx`
- `components/referral-continue.tsx`
- `lib/creator-catalog.ts`
- `lib/creator-core.ts`
- `lib/creator-referral.ts`
- `lib/creator-report.ts`
- `lib/report-csv.ts`
- `prisma/marketplace-additive.sql`
- `tests/creator-core.test.ts`

Modified files:
- `CHECK_RESULTS.txt`
- `README.md`
- `START_HERE.md`
- `VALIDATION.md`
- `app/(site)/account/page.tsx`
- `app/(site)/admin/deliveries/page.tsx`
- `app/(site)/admin/page.tsx`
- `app/(site)/artists/[slug]/page.tsx`
- `app/(site)/events/[slug]/page.tsx`
- `app/(site)/shop/[slug]/page.tsx`
- `app/(site)/studio/page.tsx`
- `app/api/checkout/route.ts`
- `app/api/health/route.ts`
- `app/api/orders/[reference]/route.ts`
- `app/globals.css`
- `app/privacy/page.tsx`
- `app/robots.ts`
- `components/cart-buttons.tsx`
- `components/checkout-form.tsx`
- `components/order-status.tsx`
- `lib/catalog.ts`
- `lib/reservations.ts`
- `prisma/schema.prisma`
- `CHANGES.md`

Removed files: none

## Official Karma logo integration (7 December 2026)

- Uses the supplied original transparent Karma artwork, with only excess transparent padding cropped and lossless WebP resizing for web delivery.
- Replaces text wordmarks in `components/header.tsx` and `components/footer.tsx` with the official image. Header has a dark background for contrast; existing page palette, navigation, cart and layout are preserved.
- Adds branded favicon, Apple touch icon and standard/maskable PWA icons; updates metadata and the web manifest. The old SVG remains for legacy clients.
- Updates the offline page and service worker static-cache version; excludes `/brand/` from page middleware to avoid unnecessary dynamic CSP processing for static assets.
- No dependency, Prisma, environment, commerce or payment changes.

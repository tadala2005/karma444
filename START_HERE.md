# Karma Curated — Creator Marketplace & Mobile release candidate

Source baseline: `Karma_Curated_Mobile_Navigation.zip`. This release retains all mobile navigation and commercial changes. The earlier commercial guide remains applicable, with the additional marketplace migration and verification below. This is an overlay, not a new Git repository. Do not replace a newer repository snapshot blindly.

Read **[MARKETPLACE_GUIDE.md](MARKETPLACE_GUIDE.md)** before the database migration. It explains creator access, commission snapshots, referral attribution, guest tickets and delivery updates. No additional environment variables or dependencies are introduced by this upgrade.

## Critical release gates

This release is **not certified production-ready**. npm registry DNS failed (EAI_AGAIN), so package-lock.json, full npm installation, Prisma validation, Next compilation, browser tests and live integrations remain unverified. No production system was modified. Do not enable payments or retire the working deployment until the gates below pass. This archive has no `.git`, `.env`, private credentials or node_modules. Keep it separate from production until validated.

### 1. Windows + Git

Install Node.js 22, Git and VS Code. Extract the ZIP to Downloads. Open PowerShell:

```powershell
cd $HOME\Documents
# If you have not already cloned the repository:
git clone https://github.com/tadala2005/karma444.git
cd karma444
git switch main
git pull --ff-only origin main
git status
git tag karma-before-commercial-upgrade
code .
```

If already cloned, open the existing folder instead. Stop if `git status` is not clean. Compare the current repository with the archive first; new GitHub changes must be merged, not overwritten. Preserve `.git` and the original `.env`. Copy the files from the extracted `karma444` folder into the existing clone only after comparing with the reviewed baseline. `CHANGES.md` lists differences from that baseline. Delete the old `vercel.json` explicitly (`git rm vercel.json` if tracked and present); an overlay cannot delete it. No force push. Do not enable automatic deployment of an unverified upgrade.

### 2. Install and lock dependencies

```powershell
npm install --package-lock-only
npm ci
npx prisma validate
npx prisma generate
npm run lint
npm test
npm run build
npm audit --audit-level=high
```

Create `.env` first (below) before Prisma validate. `npm install --package-lock-only` is a one-time required bootstrap because no registry access was available here. Commit the resulting real lockfile. CI deliberately uses `npm ci`; without the lock it will fail. Resolve actual dependency/advisory and compilation failures before deployment; do not fabricate the lockfile or suppress build errors.

### 3. Environment variables

Copy `.env.example` to `.env` if it does not exist. Never commit `.env` or paste secrets into chat. Use a separate Supabase staging project and payment test credentials before working with the live database. `git check-ignore .env` and `git ls-files .env` should show ignored/untracked respectively.

| Variable | Where / value |
|---|---|
| DATABASE_URL | Supabase Connect → Transaction pooler, port 6543; append `pgbouncer=true&connection_limit=1&sslmode=require`; URL-encode password. |
| DIRECT_URL | Supabase Connect → Session pooler, port 5432; `sslmode=require`; use same project as DATABASE_URL. |
| SESSION_SECRET | Generate separate 32 random bytes in hex (command below). Reuse old production secret if required, although old admin sessions are deliberately invalidated. |
| SUPABASE_URL | Supabase project API URL, `https://PROJECT.supabase.co`. |
| SUPABASE_SECRET_KEY | Supabase API Keys → server-side secret or existing service-role key. |
| NEXT_PUBLIC_SUPABASE_IMAGE_HOST | Hostname only, e.g. `PROJECT.supabase.co`. Matches configured image optimiser. |
| NEXT_PUBLIC_APP_URL | `http://localhost:3000` locally; actual canonical HTTPS site on Netlify. No trailing path. |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | Google Auth Platform → Clients → Web application. See callback below. |
| PAYCHANGU_ENABLED | false until all gates pass. |
| PAYCHANGU_MODE | test only in isolated staging; live only with production keys and production DB. |
| PAYCHANGU_SECRET_KEY | PayChangu merchant API key in matching mode. |
| PAYCHANGU_WEBHOOK_SECRET | PayChangu merchant webhook signing secret. |
| CRON_SECRET | Independent random 32-byte hex secret. |
| UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN | Upstash Console → Redis database → REST API credentials. Choose a region near Netlify/Supabase where possible. Production fails closed if unavailable. |
| NEXT_PUBLIC_TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY | Cloudflare dashboard → Turnstile → managed widget; add exact production hostname. Local development may omit both; use a real staging hostname for provider integration tests. |
| ADMIN_TOTP_ENCRYPTION_KEY | Generate exactly 32 random bytes in hex. Keep stable and separately backed up; rotating it without re-enrolment disables MFA. |
| RESEND_API_KEY | Resend dashboard → API Keys. Sending access only. |
| EMAIL_FROM | Verified sender, e.g. Karma Curated <orders@your-domain>; configure DNS in Resend. Public email delivery requires a verified sending domain; obtaining one may cost money. |
| ADMIN_ALERT_EMAIL | Actual business email for payment-review notifications. |
| SENTRY_DSN | Sentry free project → Client Keys (DSN). Optional server error telemetry. |
| NEXT_PUBLIC_INSTAGRAM_URL / NEXT_PUBLIC_WHATSAPP_URL | Real brand links, optional. |

Generate each secret separately:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Storage bucket remains `karma-media` (public read for catalogue, server-only write; 4 MB, JPEG/PNG/WebP). Do not recreate production data. Local `npm run dev` requires localhost origin matching exactly. All 25 runtime/config variables are listed in `.env.example` (public values are deliberately not secrets).

### 4. Database and administrator migration

1. Back up production and test recovery. Clone to a separate staging database with no live credentials or real customer PII where possible. Review `prisma/commercial-additive.sql`; it adds nullable fields and tables without deleting old records. Run it in staging Supabase SQL Editor, then apply `prisma/marketplace-additive.sql` (see `MARKETPLACE_GUIDE.md`). Existing schema drift must be reconciled before running it elsewhere. `prisma/lock-down-data-api.sql` additionally restricts direct PostgREST access; only apply when no direct clients depend on those tables. Keep Prisma owner permissions.
2. Run `npx prisma validate`, `npx prisma generate`; compare database schema via `npx prisma db pull --print`. Do not use `--force-reset`, `--accept-data-loss`, `migrate reset` or seed production. Existing Cart/Google fields from prior releases are included in the additive SQL. Confirm schema drift is only expected Prisma-level defaults/index naming, otherwise stop.
3. Set `ADMIN_TOTP_ENCRYPTION_KEY`, then enrol **every** existing administrator on staging with `npm run admin:enrol -- admin@example.com`. Add the printed base32 key to a trusted authenticator (SHA1, 6 digits, 30 seconds). Confirm one code at the CLI and wait for a fresh code before login. This updates only MFA fields, not password or role. Keep the key private, do not share terminal output. Do not deploy before enrolling production admins and configuring the identical encryption key on Netlify. Prior admin sessions become invalid. Recovery: rerun trusted CLI against the correct DB with new authenticator after confirming the administrator identity. Existing user passwords remain unchanged.
4. Run all local tests, staging browser checks and controlled test payments first. Migrate production only after the staging checks pass and a backup exists; rerun both additive SQL scripts in order against production, enrol production admins and verify health. Existing application stays compatible with nullable additions.

### 5. Google, Upstash, Turnstile, Resend, Sentry

- Google: https://console.cloud.google.com/auth/overview → External audience, basic `openid email profile`; create local Web client with origin `http://localhost:3000`, callback `http://localhost:3000/api/auth/google/callback`. Create a separate HTTPS production Web client once Netlify domain exists, use its origin and callback `/api/auth/google/callback`; publish OAuth app and satisfy Google's privacy/domain requirements. Existing password accounts are not auto-linked.
- Upstash: https://console.upstash.com/ → free Redis → copy REST URL/token. Deploy requires both. Check fail-closed behaviour in staging. No distributed throttle is applied to the signed webhook or trusted cron to keep payment recovery operational.
- Cloudflare: https://dash.cloudflare.com/ → Turnstile → Managed → allowed hostname. The server checks action and hostname. Check login, RSVP and booking in staging before launch.
- Resend: https://resend.com/ → domain verification, API key, sender. Email jobs run from scheduled reconciliation every ten minutes, so RSVP delivery may be delayed. Links expire after 30 minutes, no seat held until confirmation. No marketing email in this release.
- Sentry: https://sentry.io/ → project DSN. Server error collection is optional; no client replay/tracing, no source map upload. Confirm event delivery manually and inspect for sensitive data.

### 6. Netlify

Official docs: https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/ and https://docs.netlify.com/build/functions/scheduled-functions/ . OpenNext adapter is auto-provisioned for Next.js 15. No legacy plugin pin needed. Netlify config keeps Node 22, `.next`, `netlify/functions`. The independent function `reconcile.mjs` runs every 10 minutes, calls authenticated internal job route, and processes payments and queued mail. Free credits are finite; monitor usage and keep an emergency payment-disable switch.

1. Keep old deployment online and disable its automatic Git integration if still connected. After local/staging tests succeed, stage files and inspect `git diff --cached --name-only`; verify `.env` not staged; commit real `package-lock.json`. `git fetch origin` and `git log HEAD..origin/main --oneline`; if remote changed, reconcile without force. Push `git push origin main` only after gates pass.
2. Netlify → Add new project → import `tadala2005/karma444`, branch `main`. Build `npm run build`, publish `.next`. Set environment variables before successful deployment. Runtime and build scopes must cover relevant variables, including public image host and Turnstile key. Start with payments disabled. Use actual production URL.
3. Configure production Google client and Turnstile hostname; redeploy. Check `/api/health` (DB schema/config readiness, not external service validation). Confirm admin MFA, cart, orders, image upload, CSP, QR scanner and email. Ensure Netlify scheduled function appears and runs. Test a staging PayChangu webhook using separate test DB/key, then production live credentials only.
4. PayChangu merchant dashboard https://dashboard.paychangu.com/ → verify business, copy mode-matching API key + signing secret. Register `https://YOUR-SITE/api/paychangu/webhook`. Callback `/api/paychangu/callback` and order return URL are provided by code. Set `PAYCHANGU_MODE=live` and `PAYCHANGU_ENABLED=true` only when the controlled live transaction is ready. Redeploy, test payment and verify actual provider receipt, stock, ticket and email. Do not retire old site until rollback plan is verified.

### 7. Launch gates

Read `VALIDATION.md`, `DEPLOYMENT_CHECKLIST.md`, `PERFORMANCE.md`, `CHANGES.md`, `RUNBOOK.md`. This release intentionally does not mark every requested feature finished. All files are source-level changes with isolated unit tests; no claim of measured 3G or Lighthouse performance.

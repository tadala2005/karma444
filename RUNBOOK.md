# Operations runbook

## Failed or unknown checkout
Do not tell a customer to retry if money may have been debited. Collect order reference only, verify merchant dashboard and use the reconciliation path. Never request wallet PINs/card data. Payment webhook signature and independent provider verification are authoritative. Unconfirmed pending order does not deduct stock; virtual hold expires after 15 minutes. Late success may be fulfilled only if inventory remains available after other active holds; otherwise PAID_REVIEW.

## PAID_REVIEW
Compare reference, amount, MWK currency, provider mode and merchant receipt; contact customer, resolve availability and agree refund or fulfilment. Do not manually set PAID without transaction/stock reconciliation. Refund through authorised merchant tooling and reconcile records; automated refund and resolution UI not shipped. Retain evidence and admin audit records. Failed/refunded tickets cannot be admitted through check-in.

## Failed jobs
Netlify scheduled job runs each 10 minutes and is bearer-authenticated to the internal route. Inspect Netlify logs, provider dashboard, lastPaymentCheckAt and EmailJob status. Resend idempotency keys and job claims reduce duplicate mail; email retry window is bounded (eight attempts). Manual inspection is needed for exhausted jobs and pending orders older than seven days. Do not rotate CRON_SECRET in only one location. Do not disable webhook/reconciliation when stopping new checkout.

## Security incident
Disable new payments (`PAYCHANGU_ENABLED=false` then redeploy), keep verified webhooks and reconciliation. Rotate exposed keys, inspect audit logs and provider records. Admin recovery via trusted CLI and stable encryption key; never expose TOTP secrets or bypass authentication. Restore a known good deployment only after assessing compatibility with new pending orders/tickets; reverting to pre-reservation code can bypass holds and should be done with checkout disabled.

## Backup and retention
Before migration, export full Postgres backup using Supabase backup/export or a trusted pg_dump with the session connection, plus independent media backup. Verify restoration in isolated staging. Store encrypted backups with restricted access, never in Git. Define business-approved retention for orders, guest details, RSVP requests, outbox and logs; remove expired data only after policy/financial record obligations and a dry-run. This release does not automate deletion. Review privacy and Malawi data-protection requirements with appropriate advisers before public launch.

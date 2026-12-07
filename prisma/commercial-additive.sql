-- Review against a backed-up clone first. For the original / reviewed Karma schema only.
-- No DROP, TRUNCATE, RESET, data deletion or type conversion. Run as DB owner.
BEGIN;
ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "googleSub" TEXT;
ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "totpSecret" TEXT;
ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "lastTotpStep" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "User_googleSub_key" ON public."User"("googleSub");
CREATE TABLE IF NOT EXISTS public."Cart" (
 "id" TEXT PRIMARY KEY, "userId" TEXT CONSTRAINT "Cart_userId_key" UNIQUE REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "items" JSONB NOT NULL DEFAULT '[]'::jsonb, "revision" TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "Cart_updatedAt_idx" ON public."Cart"("updatedAt");
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "requestHash" TEXT;
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "cartId" TEXT;
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "cartRevision" TEXT;
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "lastPaymentCheckAt" TIMESTAMP(3);
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "reservationExpiresAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Order_status_lastPaymentCheckAt_idx" ON public."Order"("status","lastPaymentCheckAt");
CREATE INDEX IF NOT EXISTS "Order_status_reservationExpiresAt_idx" ON public."Order"("status","reservationExpiresAt");
CREATE TABLE IF NOT EXISTS public."AdminAudit" (
 "id" TEXT PRIMARY KEY, "actorId" TEXT NOT NULL, "method" TEXT NOT NULL, "path" TEXT NOT NULL, "action" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AdminAudit_actorId_createdAt_idx" ON public."AdminAudit"("actorId","createdAt");
CREATE TABLE IF NOT EXISTS public."Ticket" (
 "id" TEXT PRIMARY KEY, "orderId" TEXT NOT NULL REFERENCES public."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "orderItemId" TEXT NOT NULL, "eventId" TEXT NOT NULL, "serial" INTEGER NOT NULL, "code" TEXT NOT NULL CONSTRAINT "Ticket_code_key" UNIQUE,
 "checkedInAt" TIMESTAMP(3), "checkedInBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Ticket_orderItemId_serial_key" UNIQUE("orderItemId","serial")
);
CREATE INDEX IF NOT EXISTS "Ticket_orderId_idx" ON public."Ticket"("orderId");
CREATE INDEX IF NOT EXISTS "Ticket_eventId_idx" ON public."Ticket"("eventId");
CREATE TABLE IF NOT EXISTS public."EmailJob" (
 "id" TEXT PRIMARY KEY, "key" TEXT NOT NULL CONSTRAINT "EmailJob_key_key" UNIQUE, "to" TEXT NOT NULL, "subject" TEXT NOT NULL, "text" TEXT NOT NULL,
 "attempts" INTEGER NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "sentAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "EmailJob_sentAt_nextAttemptAt_idx" ON public."EmailJob"("sentAt","nextAttemptAt");
CREATE TABLE IF NOT EXISTS public."RsvpRequest" (
 "id" TEXT PRIMARY KEY, "eventId" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "userId" TEXT,
 "expiresAt" TIMESTAMP(3) NOT NULL, "confirmedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RsvpRequest_expiresAt_idx" ON public."RsvpRequest"("expiresAt");
CREATE INDEX IF NOT EXISTS "RsvpRequest_eventId_email_idx" ON public."RsvpRequest"("eventId","email");
-- Prevent exposure of newly created private tables in Supabase's Data API.
ALTER TABLE public."Cart" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."Cart" FROM anon, authenticated;
ALTER TABLE public."Ticket" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."Ticket" FROM anon, authenticated;
ALTER TABLE public."EmailJob" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."EmailJob" FROM anon, authenticated;
ALTER TABLE public."RsvpRequest" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."RsvpRequest" FROM anon, authenticated;
ALTER TABLE public."AdminAudit" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."AdminAudit" FROM anon, authenticated;
COMMIT;

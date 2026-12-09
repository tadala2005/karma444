-- Apply after commercial-additive.sql and marketplace-additive.sql.
BEGIN;
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "shippingFee" INTEGER CHECK ("shippingFee" >= 0);
CREATE INDEX IF NOT EXISTS "Order_email_status_reservationExpiresAt_idx" ON public."Order"("email","status","reservationExpiresAt");
CREATE TABLE IF NOT EXISTS public."AnalyticsDaily" ("day" TEXT NOT NULL, "event" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "AnalyticsDaily_pkey" PRIMARY KEY ("day","event"));
ALTER TABLE public."AnalyticsDaily" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."AnalyticsDaily" FROM anon, authenticated;
ALTER TABLE public."Event" ADD COLUMN IF NOT EXISTS "ticketingMode" TEXT NOT NULL DEFAULT 'KARMA' CHECK ("ticketingMode" IN ('KARMA','EXTERNAL','EDITORIAL'));
ALTER TABLE public."Event" ADD COLUMN IF NOT EXISTS "externalTicketUrl" TEXT;
ALTER TABLE public."Event" ADD COLUMN IF NOT EXISTS "organiser" TEXT;
COMMIT;

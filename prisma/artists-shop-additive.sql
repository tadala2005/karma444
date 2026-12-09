-- Apply after commercial-additive, marketplace-additive and readiness-additive.
BEGIN;
ALTER TABLE public."Artist" ADD COLUMN IF NOT EXISTS "profile" JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public."Product" ADD COLUMN IF NOT EXISTS "sizeGuide" TEXT NOT NULL DEFAULT '';
ALTER TABLE public."Product" ADD COLUMN IF NOT EXISTS "material" TEXT NOT NULL DEFAULT '';
ALTER TABLE public."Product" ADD COLUMN IF NOT EXISTS "care" TEXT NOT NULL DEFAULT '';
ALTER TABLE public."ProductVariant" ADD COLUMN IF NOT EXISTS "image" TEXT;
ALTER TABLE public."ProductVariant" ADD COLUMN IF NOT EXISTS "swatch" TEXT;
COMMIT;

-- Apply once to an existing V1.3 database, using the Prisma owner connection.
BEGIN;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "adminPermissions" TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "releaseAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "costPrice" INTEGER;
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "sku" TEXT, ADD COLUMN IF NOT EXISTS "costPrice" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "ProductVariant_sku_key" ON "ProductVariant"("sku");
CREATE INDEX IF NOT EXISTS "Product_releaseAt_featured_createdAt_idx" ON "Product"("releaseAt","featured","createdAt");
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "discountAmount" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "discountCode" TEXT, ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3);
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "costPriceSnapshot" INTEGER;
CREATE TABLE IF NOT EXISTS "RecoveryToken" ("hash" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"expiresAt" TIMESTAMP(3) NOT NULL,"usedAt" TIMESTAMP(3));
CREATE INDEX IF NOT EXISTS "RecoveryToken_userId_expiresAt_idx" ON "RecoveryToken"("userId","expiresAt");
CREATE TABLE IF NOT EXISTS "InventoryMovement" ("id" TEXT PRIMARY KEY,"productId" TEXT NOT NULL,"variantId" TEXT,"delta" INTEGER NOT NULL,"reason" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "InventoryMovement_productId_createdAt_idx" ON "InventoryMovement"("productId","createdAt");
CREATE TABLE IF NOT EXISTS "Expense" ("id" TEXT PRIMARY KEY,"description" TEXT NOT NULL,"category" TEXT NOT NULL,"amount" INTEGER NOT NULL CHECK ("amount">0),"incurredAt" TIMESTAMP(3) NOT NULL,"actorId" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "Expense_incurredAt_idx" ON "Expense"("incurredAt");
CREATE TABLE IF NOT EXISTS "RefundCase" ("id" TEXT PRIMARY KEY,"orderId" TEXT NOT NULL UNIQUE,"requestedBy" TEXT NOT NULL,"reason" TEXT NOT NULL,"status" TEXT NOT NULL DEFAULT 'REQUESTED',"amount" INTEGER NOT NULL CHECK ("amount">0),"providerReference" TEXT UNIQUE,"confirmedBy" TEXT,"restocked" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE IF NOT EXISTS "WishlistItem" ("userId" TEXT NOT NULL,"productId" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY("userId","productId"));
CREATE TABLE IF NOT EXISTS "RestockAlert" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"productId" TEXT NOT NULL,"variantId" TEXT NOT NULL DEFAULT '',"notifiedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE("userId","productId","variantId"));
CREATE INDEX IF NOT EXISTS "RestockAlert_notifiedAt_createdAt_idx" ON "RestockAlert"("notifiedAt","createdAt");
CREATE TABLE IF NOT EXISTS "Promotion" ("code" TEXT PRIMARY KEY,"percent" INTEGER NOT NULL CHECK ("percent" BETWEEN 1 AND 90),"minSubtotal" INTEGER NOT NULL DEFAULT 0,"startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"endsAt" TIMESTAMP(3),"active" BOOLEAN NOT NULL DEFAULT true,"bundleProductIds" TEXT[] NOT NULL DEFAULT '{}');
-- Track stock changes across legacy admin, checkout reconciliation and refunds. Product totals and variant movements are separate levels; do not sum them together.
CREATE OR REPLACE FUNCTION karma14_stock_history() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE previous integer := 0; next_stock integer := 0; pid text; vid text; why text;
BEGIN
 IF TG_OP <> 'INSERT' THEN previous := OLD.stock; END IF;
 IF TG_OP <> 'DELETE' THEN next_stock := NEW.stock; END IF;
 IF TG_TABLE_NAME = 'ProductVariant' THEN
  IF TG_OP = 'DELETE' THEN pid := OLD."productId"; vid := OLD.id; ELSE pid := NEW."productId"; vid := NEW.id; END IF;
 ELSE IF TG_OP = 'DELETE' THEN pid := OLD.id; ELSE pid := NEW.id; END IF; END IF;
 why := COALESCE(NULLIF(current_setting('karma.stock_reason', true), ''), TG_OP);
 IF next_stock <> previous THEN INSERT INTO "InventoryMovement"("id","productId","variantId","delta","reason") VALUES (gen_random_uuid()::text,pid,vid,next_stock-previous,why); END IF;
 IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS karma14_stock_product ON "Product";
CREATE TRIGGER karma14_stock_product AFTER INSERT OR UPDATE OF stock OR DELETE ON "Product" FOR EACH ROW EXECUTE FUNCTION karma14_stock_history();
DROP TRIGGER IF EXISTS karma14_stock_variant ON "ProductVariant";
CREATE TRIGGER karma14_stock_variant AFTER INSERT OR UPDATE OF stock OR DELETE ON "ProductVariant" FOR EACH ROW EXECUTE FUNCTION karma14_stock_history();
CREATE TABLE IF NOT EXISTS "PaymentCheck" ("id" TEXT PRIMARY KEY,"orderId" TEXT NOT NULL,"reference" TEXT NOT NULL,"providerStatus" TEXT NOT NULL,"amount" INTEGER,"currency" TEXT NOT NULL,"providerReference" TEXT,"checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "PaymentCheck_orderId_checkedAt_idx" ON "PaymentCheck"("orderId","checkedAt");
-- Constraints apply to newly introduced nullable cost fields, not historical orders.
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='karma14_product_cost_nonnegative') THEN ALTER TABLE "Product" ADD CONSTRAINT karma14_product_cost_nonnegative CHECK ("costPrice" IS NULL OR "costPrice">=0); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='karma14_variant_cost_nonnegative') THEN ALTER TABLE "ProductVariant" ADD CONSTRAINT karma14_variant_cost_nonnegative CHECK ("costPrice" IS NULL OR "costPrice">=0); END IF;
END $$;
-- New tables are server-only. Do not expose private records through Supabase Data API.
DO $$ DECLARE t text; r text; BEGIN
 FOREACH t IN ARRAY ARRAY['RecoveryToken','InventoryMovement','Expense','RefundCase','WishlistItem','RestockAlert','Promotion','PaymentCheck'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=r) THEN EXECUTE format('REVOKE ALL ON TABLE %I FROM %I',t,r); END IF; END LOOP;
 END LOOP;
END $$;
COMMIT;

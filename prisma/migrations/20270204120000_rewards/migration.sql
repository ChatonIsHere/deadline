-- IP, eddies, DT and HQ IP admins give by hand, and coupons in the news (shared/rewards.ts)
-- AlterEnum
ALTER TYPE "ip_kind" ADD VALUE 'grant';
ALTER TYPE "bank_entry_kind" ADD VALUE 'reward';

-- CreateTable
CREATE TABLE "news_coupons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "article_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "scope" TEXT NOT NULL,
    "ip" INTEGER,
    "eb" INTEGER,
    "dt" INTEGER,
    "hq_ip" INTEGER,
    "ends_at" TIMESTAMPTZ(3),
    "max_claims" INTEGER,
    "open" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "news_coupon_claims" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "coupon_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "crew_id" UUID,
    "label" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_coupon_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "target" TEXT NOT NULL,
    "runner_id" UUID,
    "crew_id" UUID,
    "label" TEXT NOT NULL,
    "ip" INTEGER,
    "eb" INTEGER,
    "dt" INTEGER,
    "hq_ip" INTEGER,
    "crew_eb" TEXT,
    "note" TEXT NOT NULL,
    "runners" INTEGER NOT NULL DEFAULT 0,
    "crews" INTEGER NOT NULL DEFAULT 0,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "news_coupons_article_id_idx" ON "news_coupons"("article_id");

-- CreateIndex
CREATE UNIQUE INDEX "news_coupon_claims_coupon_id_key_key" ON "news_coupon_claims"("coupon_id", "key");

-- CreateIndex
CREATE INDEX "news_coupon_claims_user_id_idx" ON "news_coupon_claims"("user_id");

-- CreateIndex
CREATE INDEX "grants_created_at_idx" ON "grants"("created_at");

-- AddForeignKey
ALTER TABLE "news_coupons" ADD CONSTRAINT "news_coupons_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "news_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_coupon_claims" ADD CONSTRAINT "news_coupon_claims_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "news_coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

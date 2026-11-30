-- AlterTable
ALTER TABLE "crews" ADD COLUMN     "hq_beds" INTEGER,
ADD COLUMN     "hq_description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "hq_image_id" UUID,
ADD COLUMN     "hq_living" TEXT,
ADD COLUMN     "hq_location" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "hq_name" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "hq_rent" INTEGER,
ADD COLUMN     "rent_reminded_for" TEXT;

-- AlterTable
ALTER TABLE "downtime_entries" ADD COLUMN     "morale_saved" INTEGER,
ADD COLUMN     "restore" INTEGER,
ADD COLUMN     "restore_dice" TEXT;

-- AlterTable
ALTER TABLE "runners" ADD COLUMN     "crew_home_id" UUID;

-- CreateTable
CREATE TABLE "crew_improvements" (
    "crew_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "upgrades" INTEGER NOT NULL DEFAULT 0,
    "image_id" UUID,
    "note" TEXT NOT NULL DEFAULT '',
    "lost" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_improvements_pkey" PRIMARY KEY ("crew_id","key")
);

-- CreateTable
CREATE TABLE "crew_homes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "living" TEXT NOT NULL,
    "paid" INTEGER NOT NULL,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_homes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_vehicles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT NOT NULL DEFAULT '',
    "upgrades" JSONB NOT NULL DEFAULT '[]',
    "note" TEXT NOT NULL DEFAULT '',
    "image_id" UUID,
    "garage" BOOLEAN NOT NULL DEFAULT false,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_rent_payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "period" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "by_user_id" TEXT,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_rent_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_prisoners" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "since" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_prisoners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_practices" (
    "runner_id" UUID NOT NULL,
    "crew_id" UUID NOT NULL,
    "skills" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_practices_pkey" PRIMARY KEY ("runner_id")
);

-- CreateTable
CREATE TABLE "crew_projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "weeks" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "crew_improvements_image_id_idx" ON "crew_improvements"("image_id");

-- CreateIndex
CREATE INDEX "crew_homes_crew_id_idx" ON "crew_homes"("crew_id");

-- CreateIndex
CREATE INDEX "crew_vehicles_crew_id_idx" ON "crew_vehicles"("crew_id");

-- CreateIndex
CREATE INDEX "crew_vehicles_image_id_idx" ON "crew_vehicles"("image_id");

-- CreateIndex
CREATE UNIQUE INDEX "crew_rent_payments_crew_id_period_key" ON "crew_rent_payments"("crew_id", "period");

-- CreateIndex
CREATE INDEX "crew_prisoners_crew_id_idx" ON "crew_prisoners"("crew_id");

-- CreateIndex
CREATE INDEX "crew_practices_crew_id_idx" ON "crew_practices"("crew_id");

-- CreateIndex
CREATE INDEX "crew_projects_crew_id_idx" ON "crew_projects"("crew_id");

-- CreateIndex
CREATE INDEX "crew_projects_runner_id_idx" ON "crew_projects"("runner_id");

-- CreateIndex
CREATE INDEX "crews_hq_image_id_idx" ON "crews"("hq_image_id");

-- CreateIndex
CREATE INDEX "runners_crew_home_id_idx" ON "runners"("crew_home_id");

-- AddForeignKey
ALTER TABLE "crews" ADD CONSTRAINT "crews_hq_image_id_fkey" FOREIGN KEY ("hq_image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runners" ADD CONSTRAINT "runners_crew_home_id_fkey" FOREIGN KEY ("crew_home_id") REFERENCES "crew_homes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_improvements" ADD CONSTRAINT "crew_improvements_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_improvements" ADD CONSTRAINT "crew_improvements_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_homes" ADD CONSTRAINT "crew_homes_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_vehicles" ADD CONSTRAINT "crew_vehicles_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_vehicles" ADD CONSTRAINT "crew_vehicles_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_rent_payments" ADD CONSTRAINT "crew_rent_payments_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_prisoners" ADD CONSTRAINT "crew_prisoners_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_practices" ADD CONSTRAINT "crew_practices_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_practices" ADD CONSTRAINT "crew_practices_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_projects" ADD CONSTRAINT "crew_projects_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_projects" ADD CONSTRAINT "crew_projects_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;


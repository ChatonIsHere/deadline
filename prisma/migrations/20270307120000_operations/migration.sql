-- Operations: a gig several teams run. Each team is a gig of its own under it.
-- AlterTable
ALTER TABLE "gigs" ADD COLUMN     "all_bonus" INTEGER,
ADD COLUMN     "conditions" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "debriefs_shown" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hide_debriefs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "invite_only" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "min_ip" INTEGER,
ADD COLUMN     "need_roles" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "operation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "operation_id" UUID,
ADD COLUMN     "paid_at" TIMESTAMPTZ(3),
ADD COLUMN     "team_failed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "team_name" TEXT,
ADD COLUMN     "team_position" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "gig_intel" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "gig_id" UUID NOT NULL,
    "team_id" UUID,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "image_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gig_intel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gig_intel_gig_id_idx" ON "gig_intel"("gig_id");

-- CreateIndex
CREATE INDEX "gig_intel_team_id_idx" ON "gig_intel"("team_id");

-- CreateIndex
CREATE INDEX "gig_intel_image_id_idx" ON "gig_intel"("image_id");

-- CreateIndex
CREATE INDEX "gigs_paid_at_idx" ON "gigs"("paid_at");

-- CreateIndex
CREATE INDEX "gigs_operation_id_idx" ON "gigs"("operation_id");

-- AddForeignKey
ALTER TABLE "gigs" ADD CONSTRAINT "gigs_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gig_intel" ADD CONSTRAINT "gig_intel_gig_id_fkey" FOREIGN KEY ("gig_id") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gig_intel" ADD CONSTRAINT "gig_intel_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gig_intel" ADD CONSTRAINT "gig_intel_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Gigs already finished were paid as they were completed
UPDATE "gigs" SET "paid_at" = "completed_at" WHERE "completed_at" IS NOT NULL;

-- A team doesn't have to have hazard pay: its Operation pays
ALTER TABLE "gigs" DROP CONSTRAINT "gigs_pay_positive";
ALTER TABLE "gigs" ADD CONSTRAINT "gigs_pay_positive" CHECK ("pay" > 0 OR "status" = 'draft' OR ("operation_id" IS NOT NULL AND "pay" >= 0));

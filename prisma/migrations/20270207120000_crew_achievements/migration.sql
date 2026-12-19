-- Crew Achievements and their Mystery Boxes (shared/achievements.ts)
-- CreateTable
CREATE TABLE "crew_achievements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "auto" BOOLEAN NOT NULL DEFAULT false,
    "by_user_id" TEXT,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "spent" TEXT,
    "spent_by_id" UUID,
    "spent_by" TEXT,
    "box_roll" INTEGER,
    "item_roll" INTEGER,
    "quinn" BOOLEAN NOT NULL DEFAULT false,
    "spent_at" TIMESTAMPTZ(3),

    CONSTRAINT "crew_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_achievement_runners" (
    "achievement_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,

    CONSTRAINT "crew_achievement_runners_pkey" PRIMARY KEY ("achievement_id","runner_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "crew_achievements_crew_id_key_key" ON "crew_achievements"("crew_id", "key");

-- CreateIndex
CREATE INDEX "crew_achievement_runners_runner_id_idx" ON "crew_achievement_runners"("runner_id");

-- AddForeignKey
ALTER TABLE "crew_achievements" ADD CONSTRAINT "crew_achievements_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_achievement_runners" ADD CONSTRAINT "crew_achievement_runners_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "crew_achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_achievement_runners" ADD CONSTRAINT "crew_achievement_runners_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Media rumours and their checks (shared/rumours.ts)
-- CreateTable
CREATE TABLE "rumours" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "texts" JSONB NOT NULL,
    "runner_ids" JSONB NOT NULL DEFAULT '[]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rumours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rumours_heard" (
    "rumour_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "level" TEXT NOT NULL,
    "heard_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rumours_heard_pkey" PRIMARY KEY ("rumour_id","runner_id")
);

-- CreateTable
CREATE TABLE "rumour_checks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "slot" TEXT NOT NULL,
    "roll" INTEGER,
    "credibility" INTEGER NOT NULL DEFAULT 0,
    "quinn" BOOLEAN NOT NULL DEFAULT false,
    "told" JSONB,
    "rolled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rumour_checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rumours_heard_runner_id_idx" ON "rumours_heard"("runner_id");

-- CreateIndex
CREATE UNIQUE INDEX "rumour_checks_runner_id_slot_key" ON "rumour_checks"("runner_id", "slot");

-- AddForeignKey
ALTER TABLE "rumours_heard" ADD CONSTRAINT "rumours_heard_rumour_id_fkey" FOREIGN KEY ("rumour_id") REFERENCES "rumours"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rumours_heard" ADD CONSTRAINT "rumours_heard_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rumour_checks" ADD CONSTRAINT "rumour_checks_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Projects a crew votes on and works through (crew_projects is the Studio's), each with its costs,
-- one vote a runner, and the order each runner wants them done in.
ALTER TABLE "crews" ADD COLUMN "plans_account_id" UUID;
ALTER TABLE "crews" ADD CONSTRAINT "crews_plans_account_id_fkey" FOREIGN KEY ("plans_account_id") REFERENCES "crew_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "crew_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'voting',
    "version" INTEGER NOT NULL DEFAULT 1,
    "first" BOOLEAN NOT NULL DEFAULT false,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "decided_at" TIMESTAMPTZ(3),
    "decided_by" TEXT,
    "closed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "crew_plans_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "crew_plans_crew_id_idx" ON "crew_plans"("crew_id");
ALTER TABLE "crew_plans" ADD CONSTRAINT "crew_plans_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "crew_plan_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "plan_id" UUID NOT NULL,
    "crew_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "cost" INTEGER NOT NULL,
    "done_at" TIMESTAMPTZ(3),
    "done_by" TEXT,
    "paid" INTEGER,
    "account_id" UUID,
    CONSTRAINT "crew_plan_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "crew_plan_items_plan_id_idx" ON "crew_plan_items"("plan_id");
ALTER TABLE "crew_plan_items" ADD CONSTRAINT "crew_plan_items_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "crew_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_plan_items" ADD CONSTRAINT "crew_plan_items_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "crew_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "crew_plan_votes" (
    "plan_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "yes" BOOLEAN NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "crew_plan_votes_pkey" PRIMARY KEY ("plan_id", "runner_id")
);
ALTER TABLE "crew_plan_votes" ADD CONSTRAINT "crew_plan_votes_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "crew_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "crew_plan_orders" (
    "crew_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "plans" JSONB NOT NULL,
    CONSTRAINT "crew_plan_orders_pkey" PRIMARY KEY ("crew_id", "runner_id")
);
ALTER TABLE "crew_plan_orders" ADD CONSTRAINT "crew_plan_orders_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

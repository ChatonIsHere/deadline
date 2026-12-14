-- How many of it a project needs. The cost is for one.
ALTER TABLE "crew_plan_items" ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1;

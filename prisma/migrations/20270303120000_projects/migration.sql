-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'open',
    "spec" JSONB NOT NULL DEFAULT '{}',
    "invention_id" UUID,
    "money" INTEGER NOT NULL DEFAULT 0,
    "dt_need" INTEGER NOT NULL DEFAULT 0,
    "dt_put" INTEGER NOT NULL DEFAULT 0,
    "dv" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "worked" INTEGER NOT NULL DEFAULT 0,
    "rolled" BOOLEAN NOT NULL DEFAULT false,
    "bonus" INTEGER,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "by_name" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_costs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "project_costs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "runner_id" UUID,
    "by_name" TEXT NOT NULL,
    "account_id" UUID,
    "account_name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "returned_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_invites" (
    "project_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_invites_pkey" PRIMARY KEY ("project_id","runner_id")
);

-- CreateTable
CREATE TABLE "project_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "admin" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seq" SERIAL NOT NULL,

    CONSTRAINT "project_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "projects_runner_id_status_idx" ON "projects"("runner_id", "status");

-- CreateIndex
CREATE INDEX "projects_invention_id_idx" ON "projects"("invention_id");

-- CreateIndex
CREATE INDEX "project_costs_project_id_idx" ON "project_costs"("project_id");

-- CreateIndex
CREATE INDEX "project_payments_project_id_idx" ON "project_payments"("project_id");

-- CreateIndex
CREATE INDEX "project_payments_runner_id_idx" ON "project_payments"("runner_id");

-- CreateIndex
CREATE INDEX "project_invites_runner_id_idx" ON "project_invites"("runner_id");

-- CreateIndex
CREATE INDEX "project_events_project_id_seq_idx" ON "project_events"("project_id", "seq");

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_invention_id_fkey" FOREIGN KEY ("invention_id") REFERENCES "inventions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_costs" ADD CONSTRAINT "project_costs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_payments" ADD CONSTRAINT "project_payments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_payments" ADD CONSTRAINT "project_payments_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_invites" ADD CONSTRAINT "project_invites_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_invites" ADD CONSTRAINT "project_invites_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- What's under way carries on as projects. Inventions being invented: their DT, the roll and the failed tries as they were
INSERT INTO "projects" ("runner_id", "kind", "name", "spec", "invention_id", "dt_need", "dt_put", "dv", "worked", "rolled", "failures", "by_name", "created_at")
SELECT i."runner_id", 'invent', left(coalesce(i."data"->>'name', 'An invention'), 80),
  jsonb_strip_nulls(jsonb_build_object(
    'as', coalesce(i."invent_as", 'Tech'),
    'bonus', CASE i."invent_as" WHEN 'Medtech' THEN 'TECH + Science (Chemistry) + Medical Tech' WHEN 'Netrunner' THEN 'TECH + Electronics/Security Tech + Interface' ELSE 'TECH + ' || coalesce(nullif(i."proposal"->>'skill', ''), 'repair Skill') || ' + Invention' END,
    'category', CASE i."pricing"->>'category' WHEN 'premium' THEN 'Premium' WHEN 'expensive' THEN 'Expensive' WHEN 'very-expensive' THEN 'Very Expensive' WHEN 'luxury' THEN 'Luxury' ELSE 'Super Luxury' END)),
  i."id",
  CASE i."pricing"->>'category' WHEN 'premium' THEN 1 WHEN 'expensive' THEN 7 WHEN 'very-expensive' THEN 14 WHEN 'luxury' THEN 28 ELSE 28 * greatest(1, ceil((i."pricing"->>'price')::numeric / 10000)::int) END,
  i."dt_put",
  CASE i."pricing"->>'category' WHEN 'premium' THEN 17 WHEN 'expensive' THEN 21 WHEN 'very-expensive' THEN 24 ELSE 29 END,
  CASE WHEN i."rolled" THEN 1 ELSE 0 END, i."rolled", i."failures", i."by_name", i."updated_at"
FROM "inventions" i WHERE i."status" = 'accepted' AND i."pricing" IS NOT NULL;

-- Ones being made or fitted: the job as it was, and what was paid for it
INSERT INTO "projects" ("runner_id", "kind", "name", "spec", "invention_id", "money", "dt_need", "dt_put", "dv", "quantity", "worked", "rolled", "bonus", "failures", "by_name", "created_at")
SELECT i."runner_id", i."job"->>'kind', left(coalesce(i."data"->>'name', 'An invention'), 80),
  jsonb_strip_nulls(jsonb_build_object(
    'as', CASE WHEN i."route" = 'commission' THEN 'Tech' ELSE coalesce(i."invent_as", 'Tech') END,
    'bonus', CASE WHEN i."route" <> 'commission' AND i."invent_as" = 'Medtech' THEN 'TECH + Science (Chemistry) + Medical Tech' WHEN i."route" <> 'commission' AND i."invent_as" = 'Netrunner' THEN 'TECH + Electronics/Security Tech + Interface' ELSE 'TECH + ' || coalesce(nullif(i."proposal"->>'skill', ''), 'repair Skill') || CASE i."job"->>'kind' WHEN 'fit' THEN ' + Upgrade' ELSE ' + Fabrication' END END,
    'category', i."job"->'category', 'materials', i."job"->'materials', 'yields', i."job"->'yields',
    'unit', CASE WHEN i."kind" = 'drugs' AND i."job"->>'kind' = 'make' THEN 'dose' END,
    'item', i."job"->'item', 'itemPrice', i."job"->'itemPrice', 'container', i."job"->'container',
    'description', left('Made from ' || CASE WHEN i."route" = 'commission' THEN coalesce(i."pricing"->>'npc', 'an NPC Tech') ELSE r."handle" END || '''s schematic.', 500))),
  i."id",
  coalesce((i."job"->'paid'->>'amount')::int, 0),
  (i."job"->>'dt')::int, (i."job"->>'dtPut')::int, (i."job"->>'dv')::int, (i."job"->>'quantity')::int,
  CASE WHEN (i."job"->>'rolled')::boolean THEN (i."job"->>'quantity')::int ELSE coalesce((i."job"->>'worked')::int, 0) END,
  (i."job"->>'rolled')::boolean, (i."job"->>'bonus')::int, (i."job"->>'failures')::int, coalesce(i."job"->>'by', i."by_name"),
  to_timestamp((i."job"->>'startedAt')::numeric / 1000)
FROM "inventions" i JOIN "runners" r ON r."id" = i."runner_id"
WHERE i."status" = 'known' AND jsonb_typeof(i."job") = 'object';

INSERT INTO "project_payments" ("project_id", "runner_id", "by_name", "account_id", "account_name", "amount", "created_at")
SELECT p."id", p."runner_id", r."handle", (i."job"->'paid'->>'accountId')::uuid, i."job"->'paid'->>'name', (i."job"->'paid'->>'amount')::int, p."created_at"
FROM "projects" p JOIN "inventions" i ON i."id" = p."invention_id" JOIN "runners" r ON r."id" = p."runner_id"
WHERE p."kind" <> 'invent' AND jsonb_typeof(i."job"->'paid') = 'object' AND (i."job"->'paid'->>'amount')::int > 0;

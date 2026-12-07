-- The first Night City month an HQ's rent is owed: the month after it was first given rent
ALTER TABLE "crews" ADD COLUMN "rent_from" TEXT;

-- HQs given rent this month (December 2026) and never paid: their rent starts in January, as intended
UPDATE "crews" c SET "rent_from" = '2027-01'
WHERE c."hq_living" IS NOT NULL
  AND c."rent_reminded_for" = '2026-12'
  AND NOT EXISTS (SELECT 1 FROM "crew_rent_payments" p WHERE p."crew_id" = c."id");

-- Found resources: a lifestyle the runner came by for a month. The next month start gives its DT and Humanity with no lifestyle cost, then it's gone
ALTER TABLE "runners" ADD COLUMN "found_lifestyle" TEXT;
-- The found lifestyle a month start used, for gig DT that month and to give it back if the month is skipped
ALTER TABLE "downtime_entries" ADD COLUMN "found" TEXT;

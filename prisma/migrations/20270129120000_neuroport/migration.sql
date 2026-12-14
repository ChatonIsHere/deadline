-- A runner's Neuroport as a NET Architecture: whether they've a tab for it, and what's in it
ALTER TABLE "runners" ADD COLUMN "neuroport_on" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "neuroport" JSONB;

-- Inventions: making or fitting one once it's known, and how many times that's been done
ALTER TABLE "inventions" ADD COLUMN "job" JSONB,
ADD COLUMN "made" INTEGER NOT NULL DEFAULT 0;

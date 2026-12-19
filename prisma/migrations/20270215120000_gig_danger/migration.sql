-- How hard a job is meant to be, and whether the crew got through it without a fight
CREATE TYPE "gig_danger" AS ENUM ('easy', 'typical', 'dangerous');

ALTER TABLE "gigs" ADD COLUMN "danger" "gig_danger";
ALTER TABLE "gigs" ADD COLUMN "no_combat" BOOLEAN NOT NULL DEFAULT false;

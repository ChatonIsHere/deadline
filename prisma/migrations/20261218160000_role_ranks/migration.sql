-- A rank, 1 to 10, for each of a runner's roles: { "Solo": 6, "Netrunner": 2 }
ALTER TABLE "runners" ADD COLUMN "role_ranks" JSONB NOT NULL DEFAULT '{}';

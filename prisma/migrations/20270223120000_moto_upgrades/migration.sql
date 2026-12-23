-- Which of a Family Vehicle's upgrades came through Moto, not paid for
ALTER TABLE "crew_vehicles" ADD COLUMN "moto_upgrades" JSONB NOT NULL DEFAULT '[]';

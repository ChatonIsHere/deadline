-- A Nomad's Family Vehicles (shared/motorpool.ts)
ALTER TABLE "crew_vehicles" ADD COLUMN "family" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "family_state" TEXT NOT NULL DEFAULT 'home',
ADD COLUMN "family_ready" TIMESTAMPTZ(3);

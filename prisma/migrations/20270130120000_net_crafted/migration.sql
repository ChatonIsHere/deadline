-- What's been crafted of a NET Architecture, marked by an admin
ALTER TABLE "net_architectures" ADD COLUMN "crafted" JSONB NOT NULL DEFAULT '{}';

-- What each player pinned in the compendium ("kind/id"[])
-- AlterTable
ALTER TABLE "user_prefs" ADD COLUMN "compendium_pins" JSONB NOT NULL DEFAULT '[]';

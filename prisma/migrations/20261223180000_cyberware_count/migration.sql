-- Cyberware as a count, not a list (the character sheet has the list): each piece takes 2 off
-- maximum Humanity. The list from the last migration only ever reached dev.
DROP TABLE "cyberware";
DROP TYPE "cyberware_kind";
ALTER TABLE "runners" ADD COLUMN "cyberware" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "runners" ADD CONSTRAINT "runners_cyberware" CHECK ("cyberware" >= 0);

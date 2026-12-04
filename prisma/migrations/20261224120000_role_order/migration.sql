-- The runner's roles in the order their player put them, the main one (role) wherever it is.
-- Empty until they save it: then main first, then the extras.
ALTER TABLE "runners" ADD COLUMN "role_order" JSONB NOT NULL DEFAULT '[]';

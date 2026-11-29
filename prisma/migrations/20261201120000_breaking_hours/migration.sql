-- How long a breaking news story stays in the ticker after it's published. 0 is until it's unticked.
ALTER TABLE "settings" ADD COLUMN "breaking_hours" INTEGER NOT NULL DEFAULT 24;

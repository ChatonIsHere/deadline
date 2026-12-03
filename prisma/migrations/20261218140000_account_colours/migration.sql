-- A colour for each of a runner's accounts (0 to 6, one each up to the 7-account cap), for the pay split bar and the tiles
ALTER TABLE "bank_holders" ADD COLUMN "colour" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "bank_holders" ADD CONSTRAINT "bank_holders_colour" CHECK ("colour" BETWEEN 0 AND 6);

-- In the order they were opened or joined
UPDATE "bank_holders" h SET "colour" = o.n % 7
FROM (SELECT "account_id", "runner_id", row_number() OVER (PARTITION BY "runner_id" ORDER BY "added_at", "account_id") - 1 AS n FROM "bank_holders") o
WHERE o."account_id" = h."account_id" AND o."runner_id" = h."runner_id";

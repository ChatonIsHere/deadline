-- Downtime activities: things to spend DT on, picked from a list with the note filled in. Built-in ones are seeded;
-- admins edit them, delete them and make their own, for everyone, for the players in some crews, or for some players
CREATE TYPE "activity_audience" AS ENUM ('everyone', 'crews', 'players');

CREATE TABLE "downtime_activities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "dt" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "role" TEXT,
    "band_low" TEXT,
    "band_mid" TEXT,
    "band_high" TEXT,
    "audience" "activity_audience" NOT NULL DEFAULT 'everyone',
    "built_in" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "downtime_activities_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "downtime_activities_dt" CHECK ("dt" BETWEEN 1 AND 999)
);

CREATE TABLE "downtime_activity_crews" (
    "activity_id" UUID NOT NULL,
    "crew_id" UUID NOT NULL,
    CONSTRAINT "downtime_activity_crews_pkey" PRIMARY KEY ("activity_id", "crew_id")
);
CREATE INDEX "downtime_activity_crews_crew_id_idx" ON "downtime_activity_crews"("crew_id");
ALTER TABLE "downtime_activity_crews" ADD CONSTRAINT "downtime_activity_crews_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "downtime_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "downtime_activity_crews" ADD CONSTRAINT "downtime_activity_crews_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "downtime_activity_players" (
    "activity_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    CONSTRAINT "downtime_activity_players_pkey" PRIMARY KEY ("activity_id", "user_id")
);
ALTER TABLE "downtime_activity_players" ADD CONSTRAINT "downtime_activity_players_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "downtime_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "downtime_activities" ("name", "description", "dt", "note", "role", "band_low", "band_mid", "band_high", "position", "built_in") SELECT v.*, true FROM (VALUES
    ('Therapy: standard Humanity Loss', 'A whole week of therapy, doing nothing else. A hospital charges 500eb; a Medtech uses 100eb of materials and rolls TECH + Medical Tech + 1d10 against DV15. Success: regain 2d6 Humanity (record it under Humanity), never above your maximum. Failure: the week and the materials are lost.', 7, 'Therapy: standard Humanity Loss', NULL, NULL, NULL, NULL, 0),
    ('Therapy: extreme Humanity Loss', 'A whole week of therapy, doing nothing else. A hospital charges 1,000eb; a Medtech uses 500eb of materials and rolls TECH + Medical Tech + 1d10 against DV17. Success: regain 4d6 Humanity (record it under Humanity), never above your maximum. Failure: the week and the materials are lost.', 7, 'Therapy: extreme Humanity Loss', NULL, NULL, NULL, NULL, 1),
    ('Therapy: addiction', 'A whole week of therapy, doing nothing else. A hospital charges 1,000eb; a Medtech uses 500eb of materials and rolls TECH + Medical Tech + 1d10 against DV15. Success: free of one addiction, and for a year you automatically fail rolls against that drug''s Secondary Effect.', 7, 'Therapy: addiction', NULL, NULL, NULL, NULL, 2),
    ('A day of rest', 'A day off: nothing but rest.', 1, 'A day of rest', NULL, NULL, NULL, NULL, 3),
    ('Hustle', 'A full seven days free on the Rockerboy hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Rockerboy)', 'Rockerboy', 'Roll 1d6: 1: 200eb, 2: 0eb, 3: 300eb, 4: 300eb, 5: 300eb, 6: 200eb', 'Roll 1d6: 1: 300eb, 2: 100eb, 3: 500eb, 4: 500eb, 5: 500eb, 6: 300eb', 'Roll 1d6: 1: 600eb, 2: 300eb, 3: 800eb, 4: 800eb, 5: 800eb, 6: 600eb', 10),
    ('Hustle', 'A full seven days free on the Solo hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Solo)', 'Solo', 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 200eb, 4: 100eb, 5: 0eb, 6: 100eb', 'Roll 1d6: 1: 200eb, 2: 300eb, 3: 300eb, 4: 200eb, 5: 100eb, 6: 200eb', 'Roll 1d6: 1: 500eb, 2: 600eb, 3: 600eb, 4: 500eb, 5: 300eb, 6: 500eb', 11),
    ('Hustle', 'A full seven days free on the Netrunner hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Netrunner)', 'Netrunner', 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 0eb, 4: 200eb, 5: 200eb, 6: 200eb', 'Roll 1d6: 1: 200eb, 2: 300eb, 3: 100eb, 4: 300eb, 5: 300eb, 6: 300eb', 'Roll 1d6: 1: 500eb, 2: 600eb, 3: 300eb, 4: 600eb, 5: 600eb, 6: 600eb', 12),
    ('Hustle', 'A full seven days free on the Tech hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Tech)', 'Tech', 'Roll 1d6: 1: 0eb, 2: 100eb, 3: 200eb, 4: 100eb, 5: 100eb, 6: 100eb', 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 300eb, 4: 200eb, 5: 200eb, 6: 200eb', 'Roll 1d6: 1: 300eb, 2: 500eb, 3: 600eb, 4: 500eb, 5: 500eb, 6: 500eb', 13),
    ('Hustle', 'A full seven days free on the Medtech hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Medtech)', 'Medtech', 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 100eb, 4: 0eb, 5: 200eb, 6: 100eb', 'Roll 1d6: 1: 200eb, 2: 300eb, 3: 200eb, 4: 100eb, 5: 300eb, 6: 200eb', 'Roll 1d6: 1: 500eb, 2: 600eb, 3: 500eb, 4: 300eb, 5: 600eb, 6: 500eb', 14),
    ('Hustle', 'A full seven days free on the Media hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Media)', 'Media', 'Roll 1d6: 1: 300eb, 2: 200eb, 3: 200eb, 4: 200eb, 5: 0eb, 6: 300eb', 'Roll 1d6: 1: 500eb, 2: 300eb, 3: 300eb, 4: 300eb, 5: 100eb, 6: 500eb', 'Roll 1d6: 1: 800eb, 2: 600eb, 3: 600eb, 4: 600eb, 5: 300eb, 6: 800eb', 15),
    ('Hustle', 'A full seven days free on the Exec hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Exec)', 'Exec', 'Roll 1d6: 1: 300eb, 2: 0eb, 3: 200eb, 4: 300eb, 5: 300eb, 6: 200eb', 'Roll 1d6: 1: 500eb, 2: 100eb, 3: 300eb, 4: 500eb, 5: 500eb, 6: 300eb', 'Roll 1d6: 1: 800eb, 2: 300eb, 3: 600eb, 4: 800eb, 5: 800eb, 6: 600eb', 16),
    ('Hustle', 'A full seven days free on the Lawman hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Lawman)', 'Lawman', 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 0eb, 4: 100eb, 5: 200eb, 6: 200eb', 'Roll 1d6: 1: 200eb, 2: 300eb, 3: 100eb, 4: 200eb, 5: 300eb, 6: 300eb', 'Roll 1d6: 1: 500eb, 2: 600eb, 3: 300eb, 4: 500eb, 5: 600eb, 6: 600eb', 17),
    ('Hustle', 'A full seven days free on the Fixer hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Fixer)', 'Fixer', 'Roll 1d6: 1: 200eb, 2: 200eb, 3: 200eb, 4: 0eb, 5: 200eb, 6: 300eb', 'Roll 1d6: 1: 300eb, 2: 300eb, 3: 300eb, 4: 100eb, 5: 300eb, 6: 500eb', 'Roll 1d6: 1: 600eb, 2: 600eb, 3: 600eb, 4: 300eb, 5: 600eb, 6: 800eb', 18),
    ('Hustle', 'A full seven days free on the Nomad hustle. Roll 1d6 and take the week''s pay for your rank, then put it in the bank.', 7, 'Hustle (Nomad)', 'Nomad', 'Roll 1d6: 1: 100eb, 2: 100eb, 3: 100eb, 4: 200eb, 5: 100eb, 6: 0eb', 'Roll 1d6: 1: 200eb, 2: 200eb, 3: 200eb, 4: 300eb, 5: 200eb, 6: 100eb', 'Roll 1d6: 1: 500eb, 2: 500eb, 3: 500eb, 4: 600eb, 5: 500eb, 6: 300eb', 19)
) AS v("name", "description", "dt", "note", "role", "band_low", "band_mid", "band_high", "position");

-- Money left to a runner or crew that's since been deleted goes to the backup, so its line stays
ALTER TABLE "will_bequests"
    DROP CONSTRAINT "will_bequests_heir_runner_id_fkey",
    DROP CONSTRAINT "will_bequests_heir_crew_id_fkey",
    DROP CONSTRAINT "will_bequests_one_heir",
    -- A crew and its accounts go one after the other, so for a moment there's an account and no crew
    DROP CONSTRAINT "will_bequests_crew_account",
    ADD CONSTRAINT "will_bequests_heir_runner_id_fkey" FOREIGN KEY ("heir_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "will_bequests_heir_crew_id_fkey" FOREIGN KEY ("heir_crew_id") REFERENCES "crews"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "will_bequests_one_heir" CHECK ("heir_runner_id" IS NULL OR "heir_crew_id" IS NULL);

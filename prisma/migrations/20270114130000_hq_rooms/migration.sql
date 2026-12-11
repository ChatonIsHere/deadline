-- HQ rooms: a rent share can be a room in the HQ, which a runner moves into (their living is then
-- the room: the HQ's place on the living table, its rent paid through the share). A room can be
-- empty, or offered to a runner who hasn't moved in yet. Plain shares stay, for members living elsewhere.
ALTER TABLE "crew_rent_shares" ALTER COLUMN "runner_id" DROP NOT NULL;
ALTER TABLE "crew_rent_shares" ADD COLUMN "room" TEXT;
ALTER TABLE "crew_rent_shares" ADD COLUMN "offered_to_id" UUID;
ALTER TABLE "crew_rent_shares" ADD CONSTRAINT "crew_rent_shares_offered_to_id_fkey" FOREIGN KEY ("offered_to_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "crew_rent_shares_offered_to_id_idx" ON "crew_rent_shares"("offered_to_id");

ALTER TABLE "runners" ADD COLUMN "crew_room_id" UUID;
ALTER TABLE "runners" ADD CONSTRAINT "runners_crew_room_id_fkey" FOREIGN KEY ("crew_room_id") REFERENCES "crew_rent_shares"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "runners_crew_room_id_idx" ON "runners"("crew_room_id");

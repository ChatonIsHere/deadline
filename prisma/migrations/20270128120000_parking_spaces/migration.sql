-- What a crew's HQ's and a runner's own parking spaces are for. Null: any vehicle, as many as the place has.
ALTER TABLE "crews" ADD COLUMN "hq_spaces" JSONB;
ALTER TABLE "runners" ADD COLUMN "parking_spaces" JSONB;

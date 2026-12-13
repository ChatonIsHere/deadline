-- Records of a finished gig, kept as files in a folder: which folder a runner's are in, so there's one for each gig.
-- Deleting the folder forgets it, and they can be saved again
CREATE TABLE "gig_records" (
    "gig_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "folder_id" UUID NOT NULL,
    CONSTRAINT "gig_records_pkey" PRIMARY KEY ("gig_id", "runner_id")
);
CREATE INDEX "gig_records_runner_id_idx" ON "gig_records"("runner_id");
CREATE INDEX "gig_records_folder_id_idx" ON "gig_records"("folder_id");
ALTER TABLE "gig_records" ADD CONSTRAINT "gig_records_gig_id_fkey" FOREIGN KEY ("gig_id") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gig_records" ADD CONSTRAINT "gig_records_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gig_records" ADD CONSTRAINT "gig_records_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "stored_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Whether a runner's are saved by themselves when a gig finishes, what they always record, and where it goes
ALTER TABLE "runners" ADD COLUMN "auto_records" JSONB;

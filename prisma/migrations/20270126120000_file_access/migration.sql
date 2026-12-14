-- Who in a crew can do what with its files: on a folder or a file, or on a whole drive. Without any
-- it's as it was: everyone sees and adds, and those who design the crew's NET change everything.
ALTER TABLE "stored_files" ADD COLUMN "access" JSONB;

CREATE TABLE "file_drive_access" (
    "crew_id" UUID NOT NULL,
    "drive" TEXT NOT NULL,
    "access" JSONB NOT NULL,

    CONSTRAINT "file_drive_access_pkey" PRIMARY KEY ("crew_id", "drive")
);
ALTER TABLE "file_drive_access" ADD CONSTRAINT "file_drive_access_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

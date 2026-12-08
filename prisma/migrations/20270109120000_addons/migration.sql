-- Add-on books (the table's homebrew) an admin has turned on: their ids from src/shared/compendium/books.ts
ALTER TABLE "settings" ADD COLUMN "addons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

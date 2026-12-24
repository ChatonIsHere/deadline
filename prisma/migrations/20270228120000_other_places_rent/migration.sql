-- Crews with places but no HQ were never charged for them. They are from January 2027, and nothing before it
UPDATE "crews" SET "rent_from" = '2027-01' WHERE "hq_living" IS NULL AND "hq_other_rent" > 0 AND ("rent_from" IS NULL OR "rent_from" < '2027-01');

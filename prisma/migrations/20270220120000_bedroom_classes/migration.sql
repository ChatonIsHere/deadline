-- What installing a bedroom of each class costs (src/shared/properties.ts ROOM_CLASSES). None saved: the board's own
CREATE TABLE "living_class_costs" (
    "key" TEXT NOT NULL,
    "install" INTEGER NOT NULL,
    CONSTRAINT "living_class_costs_pkey" PRIMARY KEY ("key")
);

-- Bedrooms crews built in open buildings before had what the building gives: they're that class now, so nobody's DT or Humanity changes
UPDATE "properties" p
SET "rooms" = (
    SELECT jsonb_agg(CASE WHEN (r->>'beds')::int > 0 THEN r || jsonb_build_object('class', c.class) ELSE r END ORDER BY n)
    FROM jsonb_array_elements(p."rooms") WITH ORDINALITY AS x(r, n)
)
FROM (VALUES (10, 4, -1, 'cube'), (14, 5, 0, 'low'), (21, 8, 3, 'middle'), (28, 11, 7, 'high')) AS c(dt_month, dt_gig, humanity, class)
WHERE p."crew_id" IS NOT NULL AND p."open" AND jsonb_array_length(p."rooms") > 0
  AND p."dt_month" = c.dt_month AND p."dt_gig" = c.dt_gig AND p."humanity" = c.humanity;

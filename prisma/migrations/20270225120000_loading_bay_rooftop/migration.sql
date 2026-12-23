-- The Industrial Unit has a loading bay, not just its door, and the Abandoned Factory's rooftop is a room
-- while its way in from below isn't: the description says it's there. Each stays the same room, renamed.
CREATE FUNCTION pg_temp.renamed(rooms jsonb) RETURNS jsonb LANGUAGE sql AS $$
    SELECT COALESCE(jsonb_agg(CASE
        WHEN r->>'name' = 'Loading door' THEN r || '{"name": "Loading bay"}'::jsonb
        WHEN r->>'name' = 'Rooftop/underground access' AND r->'purposes' = '["access"]'::jsonb THEN r || '{"name": "Rooftop", "purposes": ["outdoor"]}'::jsonb
        WHEN r->>'name' = 'Rooftop/underground access' THEN r || '{"name": "Rooftop"}'::jsonb
        ELSE r END ORDER BY n), '[]'::jsonb)
    FROM jsonb_array_elements(rooms) WITH ORDINALITY AS x(r, n)
$$;
UPDATE "property_templates" SET "rooms" = pg_temp.renamed("rooms") WHERE "key" IN ('industrial-unit', 'abandoned-factory');
UPDATE "properties" SET "rooms" = pg_temp.renamed("rooms") WHERE "key" IN ('industrial-unit', 'abandoned-factory');
UPDATE "property_templates" SET "description" = replace("description", 'a loading door big enough to drive through', 'a loading bay big enough to drive into') WHERE "key" = 'industrial-unit';
UPDATE "properties" SET "description" = replace("description", 'a loading door big enough to drive through', 'a loading bay big enough to drive into') WHERE "key" = 'industrial-unit';

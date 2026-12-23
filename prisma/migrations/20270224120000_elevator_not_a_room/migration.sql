-- The penthouse's private elevator is a way in, not a room: its description says it's there.
-- One somebody's given a use, or put furnishings in, stays.
UPDATE "property_templates" AS t SET "rooms" = (
    SELECT COALESCE(jsonb_agg(r ORDER BY n), '[]'::jsonb) FROM jsonb_array_elements(t."rooms") WITH ORDINALITY AS x(r, n)
    WHERE NOT (r->>'name' = 'Private elevator' AND r->'purposes' = '["access"]'::jsonb)
)
WHERE t."key" = 'luxury-penthouse' AND t."rooms" @> '[{"name": "Private elevator"}]'::jsonb;

UPDATE "properties" AS p SET "rooms" = (
    SELECT COALESCE(jsonb_agg(r ORDER BY n), '[]'::jsonb) FROM jsonb_array_elements(p."rooms") WITH ORDINALITY AS x(r, n)
    WHERE NOT (r->>'name' = 'Private elevator' AND r->'purposes' = '["access"]'::jsonb AND COALESCE(r->'for', '[]'::jsonb) = '[]'::jsonb
        AND NOT EXISTS (SELECT 1 FROM "furnishings" f WHERE f."property_id" = p."id" AND f."room_id"::text = r->>'id'))
)
WHERE p."key" = 'luxury-penthouse' AND p."rooms" @> '[{"name": "Private elevator"}]'::jsonb;

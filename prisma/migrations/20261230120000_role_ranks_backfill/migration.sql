-- Ranks arrived after many runners were made, as an empty map. The edit form shows a role with no
-- rank as rank 1, and saving it stores 1, but until then the board had nothing: hustles said "no
-- rank set" and paid nothing. Every role without a rank gets the 1 it was shown with.
UPDATE "runners" r
SET "role_ranks" = (
    SELECT COALESCE(jsonb_object_agg(role, 1), '{}'::jsonb)
    FROM (SELECT DISTINCT x AS role FROM jsonb_array_elements_text(jsonb_build_array(r."role") || r."extra_roles") AS x WHERE x <> '') roles
) || r."role_ranks"
WHERE EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(jsonb_build_array(r."role") || r."extra_roles") AS x
    WHERE x <> '' AND NOT (r."role_ranks" ? x)
);

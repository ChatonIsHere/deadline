-- One-tap hustle: a player's choice to have a hustle spent, rolled by Quinn and banked in one go.
-- Off until they switch it on (it needs Roll with Quinn on as well).
ALTER TABLE "user_prefs" ADD COLUMN "one_tap_hustle" BOOLEAN NOT NULL DEFAULT false;

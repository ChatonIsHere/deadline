-- Out-of-character messages: the player talking, not their character. The web tucks them away after a day.
ALTER TABLE "chat_messages" ADD COLUMN "ooc" BOOLEAN NOT NULL DEFAULT false;

-- Money put in or taken out of a crew's account, shown in the crew chat as a money card rather than a line of text
ALTER TABLE "chat_messages" ADD COLUMN "money" JSONB;

-- Asking for money in a chat: from one character to the other in a direct chat, or to the crew
-- in a crew chat. Paying it sends the money as usual (a transfer, or out of a crew account).
CREATE TYPE "money_request_status" AS ENUM ('open', 'paid', 'declined', 'cancelled');

CREATE TABLE "money_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chat_message_id" UUID NOT NULL,
    "from_runner_id" UUID NOT NULL,
    "to_runner_id" UUID,
    "crew_id" UUID,
    "amount" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "status" "money_request_status" NOT NULL DEFAULT 'open',
    "decided_at" TIMESTAMPTZ(3),
    "decided_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "money_requests_pkey" PRIMARY KEY ("id"),
    -- Asked of one character or one crew
    CONSTRAINT "money_requests_one_payer" CHECK (("to_runner_id" IS NULL) <> ("crew_id" IS NULL)),
    CONSTRAINT "money_requests_amount" CHECK ("amount" > 0)
);

CREATE UNIQUE INDEX "money_requests_chat_message_id_key" ON "money_requests"("chat_message_id");
CREATE INDEX "money_requests_from_runner_id_idx" ON "money_requests"("from_runner_id");
CREATE INDEX "money_requests_to_runner_id_idx" ON "money_requests"("to_runner_id");
CREATE INDEX "money_requests_crew_id_idx" ON "money_requests"("crew_id");

ALTER TABLE "money_requests" ADD CONSTRAINT "money_requests_chat_message_id_fkey" FOREIGN KEY ("chat_message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "money_requests" ADD CONSTRAINT "money_requests_from_runner_id_fkey" FOREIGN KEY ("from_runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "money_requests" ADD CONSTRAINT "money_requests_to_runner_id_fkey" FOREIGN KEY ("to_runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "money_requests" ADD CONSTRAINT "money_requests_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

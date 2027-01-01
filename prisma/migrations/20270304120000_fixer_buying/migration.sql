-- Who a Fixer buys things for: a runner, or everyone in a crew
CREATE TABLE "fixer_clients" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fixer_id" UUID NOT NULL,
    "runner_id" UUID,
    "crew_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fixer_clients_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fixer_clients_one" CHECK (("runner_id" IS NULL) <> ("crew_id" IS NULL))
);
CREATE UNIQUE INDEX "fixer_clients_fixer_id_runner_id_key" ON "fixer_clients"("fixer_id", "runner_id");
CREATE UNIQUE INDEX "fixer_clients_fixer_id_crew_id_key" ON "fixer_clients"("fixer_id", "crew_id");
CREATE INDEX "fixer_clients_runner_id_idx" ON "fixer_clients"("runner_id");
CREATE INDEX "fixer_clients_crew_id_idx" ON "fixer_clients"("crew_id");

-- Something a runner asked a Fixer to buy for them, in the chat between them
CREATE TABLE "fixer_purchases" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chat_message_id" UUID NOT NULL,
    "buyer_id" UUID NOT NULL,
    "fixer_id" UUID NOT NULL,
    "account_id" UUID,
    "amount" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "status" "money_request_status" NOT NULL DEFAULT 'open',
    "discount" INTEGER,
    "back" INTEGER,
    "kept" INTEGER,
    "decided_at" TIMESTAMPTZ(3),
    "decided_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fixer_purchases_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fixer_purchases_amount" CHECK ("amount" > 0)
);
CREATE UNIQUE INDEX "fixer_purchases_chat_message_id_key" ON "fixer_purchases"("chat_message_id");
CREATE INDEX "fixer_purchases_buyer_id_idx" ON "fixer_purchases"("buyer_id");
CREATE INDEX "fixer_purchases_fixer_id_idx" ON "fixer_purchases"("fixer_id");

ALTER TABLE "fixer_clients" ADD CONSTRAINT "fixer_clients_fixer_id_fkey" FOREIGN KEY ("fixer_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_clients" ADD CONSTRAINT "fixer_clients_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_clients" ADD CONSTRAINT "fixer_clients_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_purchases" ADD CONSTRAINT "fixer_purchases_chat_message_id_fkey" FOREIGN KEY ("chat_message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_purchases" ADD CONSTRAINT "fixer_purchases_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_purchases" ADD CONSTRAINT "fixer_purchases_fixer_id_fkey" FOREIGN KEY ("fixer_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "fixer_purchases" ADD CONSTRAINT "fixer_purchases_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

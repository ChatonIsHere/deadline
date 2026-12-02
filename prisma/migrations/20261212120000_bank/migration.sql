-- Banking for runners: accounts (shared or not), their money in and out, and money sent in direct chats.
-- Also cards attached to chat messages, and chats a player has closed.

-- CreateEnum
CREATE TYPE "bank_entry_kind" AS ENUM ('opening', 'gig', 'transferIn', 'transferOut', 'spend', 'crewDonation', 'crewWithdrawal', 'rent', 'admin');

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "cards" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "chat_hidden" (
    "chat_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "hidden_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_hidden_pkey" PRIMARY KEY ("chat_id","user_id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_holders" (
    "account_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_holders_pkey" PRIMARY KEY ("account_id","runner_id")
);

-- CreateTable
CREATE TABLE "bank_invites" (
    "account_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "invited_by_runner_id" UUID,
    "invited_by_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_invites_pkey" PRIMARY KEY ("account_id","runner_id")
);

-- CreateTable
CREATE TABLE "bank_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "kind" "bank_entry_kind" NOT NULL,
    "note" TEXT,
    "runner_id" UUID,
    "by_name" TEXT,
    "by_user_id" TEXT,
    "gig_id" UUID,
    "crew_id" UUID,
    "transfer_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_transfers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "from_runner_id" UUID NOT NULL,
    "to_runner_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "from_account_id" UUID,
    "to_account_id" UUID,
    "chat_message_id" UUID NOT NULL,
    "by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "chat_hidden_user_id_idx" ON "chat_hidden"("user_id");

-- CreateIndex
CREATE INDEX "bank_holders_runner_id_idx" ON "bank_holders"("runner_id");

-- CreateIndex
CREATE INDEX "bank_invites_runner_id_idx" ON "bank_invites"("runner_id");

-- CreateIndex
CREATE INDEX "bank_entries_account_id_created_at_idx" ON "bank_entries"("account_id", "created_at");

-- CreateIndex
CREATE INDEX "bank_entries_transfer_id_idx" ON "bank_entries"("transfer_id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_transfers_chat_message_id_key" ON "bank_transfers"("chat_message_id");

-- CreateIndex
CREATE INDEX "bank_transfers_from_runner_id_idx" ON "bank_transfers"("from_runner_id");

-- CreateIndex
CREATE INDEX "bank_transfers_to_runner_id_idx" ON "bank_transfers"("to_runner_id");

-- AddForeignKey
ALTER TABLE "chat_hidden" ADD CONSTRAINT "chat_hidden_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_holders" ADD CONSTRAINT "bank_holders_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_holders" ADD CONSTRAINT "bank_holders_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_invites" ADD CONSTRAINT "bank_invites_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_invites" ADD CONSTRAINT "bank_invites_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "bank_transfers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_from_runner_id_fkey" FOREIGN KEY ("from_runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_to_runner_id_fkey" FOREIGN KEY ("to_runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_chat_message_id_fkey" FOREIGN KEY ("chat_message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- One primary account per runner
CREATE UNIQUE INDEX "bank_holders_one_primary" ON "bank_holders"("runner_id") WHERE "primary";

-- Money sent is more than nothing
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_amount_check" CHECK ("amount" > 0);

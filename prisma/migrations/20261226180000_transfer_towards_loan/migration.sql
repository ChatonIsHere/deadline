-- Money sent in a chat by a borrower that the lender counted as a payment on the loan (or plan)
ALTER TABLE "bank_transfers" ADD COLUMN "loan_id" UUID;
ALTER TABLE "bank_transfers" ADD CONSTRAINT "bank_transfers_loan_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

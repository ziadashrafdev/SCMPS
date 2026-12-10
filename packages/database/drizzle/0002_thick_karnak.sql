ALTER TABLE "payment_transactions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "payment_transactions" CASCADE;--> statement-breakpoint
DROP INDEX "fines_status_idx";--> statement-breakpoint
ALTER TABLE "fines" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "fines" DROP COLUMN "paid_at";--> statement-breakpoint
DROP TYPE "public"."fine_status";--> statement-breakpoint
DROP TYPE "public"."payment_transaction_status";
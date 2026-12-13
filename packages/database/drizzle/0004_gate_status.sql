CREATE TYPE "public"."gate_status" AS ENUM('OPEN', 'CLOSED');--> statement-breakpoint
ALTER TABLE "gates" ADD COLUMN "status" "gate_status" DEFAULT 'CLOSED' NOT NULL;

ALTER TABLE "parking_permits" ALTER COLUMN "zone_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "permit_requests" ALTER COLUMN "zone_id" DROP NOT NULL;
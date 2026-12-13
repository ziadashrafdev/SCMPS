ALTER TABLE "parking_permits" DROP CONSTRAINT "parking_permits_issued_by_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "permit_requests" DROP CONSTRAINT "permit_requests_requested_by_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "permit_requests" DROP CONSTRAINT "permit_requests_reviewed_by_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "vehicles" DROP CONSTRAINT "vehicles_owner_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "violations" DROP CONSTRAINT "violations_recorded_by_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "violations" DROP CONSTRAINT "violations_reviewed_by_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "parking_permits" ALTER COLUMN "issued_by_user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "permit_requests" ALTER COLUMN "requested_by_user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "violations" ALTER COLUMN "recorded_by_user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_issued_by_user_id_user_id_fk" FOREIGN KEY ("issued_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_requested_by_user_id_user_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_recorded_by_user_id_user_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
CREATE TYPE "public"."access_event_type" AS ENUM('ENTRY', 'EXIT', 'VERIFICATION');--> statement-breakpoint
CREATE TYPE "public"."authorization_status" AS ENUM('AUTHORIZED', 'UNAUTHORIZED');--> statement-breakpoint
CREATE TYPE "public"."fine_status" AS ENUM('UNPAID', 'PAID');--> statement-breakpoint
CREATE TYPE "public"."occupancy_source" AS ENUM('SENSOR', 'MANUAL');--> statement-breakpoint
CREATE TYPE "public"."parking_space_status" AS ENUM('AVAILABLE', 'OCCUPIED');--> statement-breakpoint
CREATE TYPE "public"."payment_transaction_status" AS ENUM('PENDING', 'SUCCESS', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."permit_request_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."permit_status" AS ENUM('ACTIVE', 'EXPIRED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."permit_type" AS ENUM('CAMPUS', 'VISITOR');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('CAMPUS_MEMBER', 'PARKING_ADMINISTRATOR', 'SECURITY_OFFICER', 'SYSTEM_ADMINISTRATOR', 'UNIVERSITY_MANAGEMENT');--> statement-breakpoint
CREATE TYPE "public"."violation_status" AS ENUM('PENDING', 'CONFIRMED', 'CANCELLED');--> statement-breakpoint
CREATE TABLE "access_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid,
	"gate_id" uuid,
	"zone_id" uuid,
	"recognized_plate" text NOT NULL,
	"event_type" "access_event_type" NOT NULL,
	"authorization_status" "authorization_status" NOT NULL,
	"details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fine_policies" (
	"violation_type" text PRIMARY KEY NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	CONSTRAINT "fine_policies_amount_positive" CHECK ("fine_policies"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "fines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"violation_id" uuid NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"status" "fine_status" DEFAULT 'UNPAID' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "fines_violation_id_unique" UNIQUE("violation_id"),
	CONSTRAINT "fines_amount_positive" CHECK ("fines"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "gates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"zone_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "occupancy_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parking_space_id" uuid NOT NULL,
	"previous_status" "parking_space_status" NOT NULL,
	"new_status" "parking_space_status" NOT NULL,
	"source" "occupancy_source" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_permits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"zone_id" uuid NOT NULL,
	"permit_type" "permit_type" NOT NULL,
	"status" "permit_status" DEFAULT 'ACTIVE' NOT NULL,
	"request_id" uuid,
	"visitor_id" uuid,
	"issued_by_user_id" text NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"expiry_date" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parking_permits_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "parking_permits_combination" CHECK (("parking_permits"."permit_type" = 'CAMPUS' AND "parking_permits"."request_id" IS NOT NULL AND "parking_permits"."visitor_id" IS NULL) OR ("parking_permits"."permit_type" = 'VISITOR' AND "parking_permits"."request_id" IS NULL AND "parking_permits"."visitor_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "parking_spaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"zone_id" uuid NOT NULL,
	"space_number" text NOT NULL,
	"status" "parking_space_status" DEFAULT 'AVAILABLE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"capacity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parking_zones_capacity_nonnegative" CHECK ("parking_zones"."capacity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "payment_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fine_id" uuid NOT NULL,
	"external_reference" text NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"status" "payment_transaction_status" DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permit_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"requested_by_user_id" text NOT NULL,
	"zone_id" uuid NOT NULL,
	"status" "permit_request_status" DEFAULT 'PENDING' NOT NULL,
	"rejection_reason" text,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permit_requests_rejection_reason" CHECK (("permit_requests"."status" != 'REJECTED') OR ("permit_requests"."rejection_reason" IS NOT NULL AND btrim("permit_requests"."rejection_reason") != ''))
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" text,
	"plate_number" text NOT NULL,
	"make" text,
	"model" text,
	"color" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_plate_number_unique" UNIQUE("plate_number")
);
--> statement-breakpoint
CREATE TABLE "violations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"recorded_by_user_id" text NOT NULL,
	"zone_id" uuid NOT NULL,
	"violation_type" text NOT NULL,
	"description" text NOT NULL,
	"status" "violation_status" DEFAULT 'PENDING' NOT NULL,
	"cancellation_reason" text,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "violations_cancellation_reason" CHECK (("violations"."status" != 'CANCELLED') OR ("violations"."cancellation_reason" IS NOT NULL AND btrim("violations"."cancellation_reason") != ''))
);
--> statement-breakpoint
CREATE TABLE "visitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"plate_number" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "impersonated_by" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" "user_role" DEFAULT 'CAMPUS_MEMBER' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "university_id" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "banned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_reason" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_expires" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_gate_id_gates_id_fk" FOREIGN KEY ("gate_id") REFERENCES "public"."gates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fines" ADD CONSTRAINT "fines_violation_id_violations_id_fk" FOREIGN KEY ("violation_id") REFERENCES "public"."violations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gates" ADD CONSTRAINT "gates_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupancy_history" ADD CONSTRAINT "occupancy_history_parking_space_id_parking_spaces_id_fk" FOREIGN KEY ("parking_space_id") REFERENCES "public"."parking_spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_request_id_permit_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."permit_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_visitor_id_visitors_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."visitors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_permits" ADD CONSTRAINT "parking_permits_issued_by_user_id_user_id_fk" FOREIGN KEY ("issued_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_spaces" ADD CONSTRAINT "parking_spaces_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_fine_id_fines_id_fk" FOREIGN KEY ("fine_id") REFERENCES "public"."fines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_requested_by_user_id_user_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permit_requests" ADD CONSTRAINT "permit_requests_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_recorded_by_user_id_user_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_zone_id_parking_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."parking_zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "access_logs_vehicle_idx" ON "access_logs" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "access_logs_zone_idx" ON "access_logs" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "access_logs_plate_idx" ON "access_logs" USING btree ("recognized_plate");--> statement-breakpoint
CREATE INDEX "access_logs_created_idx" ON "access_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "fines_status_idx" ON "fines" USING btree ("status");--> statement-breakpoint
CREATE INDEX "gates_zone_idx" ON "gates" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "gates_active_idx" ON "gates" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "occupancy_history_space_idx" ON "occupancy_history" USING btree ("parking_space_id");--> statement-breakpoint
CREATE INDEX "occupancy_history_created_idx" ON "occupancy_history" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "parking_permits_vehicle_idx" ON "parking_permits" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "parking_permits_zone_idx" ON "parking_permits" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "parking_permits_status_idx" ON "parking_permits" USING btree ("status");--> statement-breakpoint
CREATE INDEX "parking_permits_expiry_idx" ON "parking_permits" USING btree ("expiry_date");--> statement-breakpoint
CREATE UNIQUE INDEX "parking_spaces_zone_space_unique" ON "parking_spaces" USING btree ("zone_id","space_number");--> statement-breakpoint
CREATE INDEX "parking_spaces_zone_idx" ON "parking_spaces" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "parking_spaces_status_idx" ON "parking_spaces" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_transactions_external_ref_unique" ON "payment_transactions" USING btree ("external_reference");--> statement-breakpoint
CREATE INDEX "payment_transactions_fine_idx" ON "payment_transactions" USING btree ("fine_id");--> statement-breakpoint
CREATE INDEX "payment_transactions_status_idx" ON "payment_transactions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "permit_requests_vehicle_idx" ON "permit_requests" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "permit_requests_requested_by_idx" ON "permit_requests" USING btree ("requested_by_user_id");--> statement-breakpoint
CREATE INDEX "permit_requests_zone_idx" ON "permit_requests" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "permit_requests_status_idx" ON "permit_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "vehicles_owner_idx" ON "vehicles" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "vehicles_plate_idx" ON "vehicles" USING btree ("plate_number");--> statement-breakpoint
CREATE INDEX "violations_vehicle_idx" ON "violations" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "violations_recorded_by_idx" ON "violations" USING btree ("recorded_by_user_id");--> statement-breakpoint
CREATE INDEX "violations_zone_idx" ON "violations" USING btree ("zone_id");--> statement-breakpoint
CREATE INDEX "violations_status_idx" ON "violations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "visitors_plate_idx" ON "visitors" USING btree ("plate_number");--> statement-breakpoint
CREATE INDEX "user_role_idx" ON "user" USING btree ("role");--> statement-breakpoint
CREATE INDEX "user_university_id_idx" ON "user" USING btree ("university_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_university_id_unique" UNIQUE("university_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "parking_permits_active_visitor_plate_unique"
ON "parking_permits" ("vehicle_id")
WHERE "permit_type" = 'VISITOR' AND "status" = 'ACTIVE';
--> statement-breakpoint
ALTER TABLE "parking_permits"
ADD CONSTRAINT "parking_permits_visitor_24_hours"
CHECK ("permit_type" != 'VISITOR' OR "expiry_date" = "start_date" + INTERVAL '24 hours');
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_vehicle_owner_limit()
RETURNS trigger AS $$
BEGIN
  IF NEW.owner_user_id IS NOT NULL AND (
    TG_OP = 'INSERT'
    OR OLD.owner_user_id IS DISTINCT FROM NEW.owner_user_id
  ) AND (
    SELECT count(*) FROM vehicles
    WHERE owner_user_id = NEW.owner_user_id
      AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) >= 2 THEN
    RAISE EXCEPTION 'A campus member cannot own more than two vehicles';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER vehicles_owner_limit
BEFORE INSERT OR UPDATE OF owner_user_id ON vehicles
FOR EACH ROW EXECUTE FUNCTION enforce_vehicle_owner_limit();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_confirmed_violation_fine()
RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM violations
    WHERE id = NEW.violation_id AND status = 'CONFIRMED'
  ) THEN
    RAISE EXCEPTION 'A fine can only be created for a confirmed violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER fines_confirmed_violation
BEFORE INSERT OR UPDATE OF violation_id ON fines
FOR EACH ROW EXECUTE FUNCTION enforce_confirmed_violation_fine();
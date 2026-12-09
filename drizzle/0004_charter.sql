CREATE TABLE "charter" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"version" integer NOT NULL,
	"why" text NOT NULL,
	"horizon_years" integer NOT NULL,
	"max_drop_pct" integer NOT NULL,
	"emergency_rule" text,
	"rules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"needs_both" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cooling_hours" integer DEFAULT 24 NOT NULL,
	"created_by" text,
	"created_by_name" text NOT NULL,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "charter_signature" (
	"charter_id" text NOT NULL,
	"user_id" text NOT NULL,
	"user_name" text NOT NULL,
	"signed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decision" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"kind" text NOT NULL,
	"summary" text NOT NULL,
	"reason" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"charter_version" integer,
	"requested_by" text,
	"requested_by_name" text NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"earliest_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'en_attente' NOT NULL,
	"decided_by" text,
	"decided_by_name" text,
	"decided_at" timestamp with time zone,
	"decision_note" text,
	"txn_id" text,
	"done_at" timestamp with time zone,
	"demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "charter" ADD CONSTRAINT "charter_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charter" ADD CONSTRAINT "charter_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charter_signature" ADD CONSTRAINT "charter_signature_charter_id_charter_id_fk" FOREIGN KEY ("charter_id") REFERENCES "public"."charter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decision" ADD CONSTRAINT "decision_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "charter_household_version_idx" ON "charter" USING btree ("household_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "charter_signature_idx" ON "charter_signature" USING btree ("charter_id","user_id");--> statement-breakpoint
CREATE INDEX "decision_household_idx" ON "decision" USING btree ("household_id","status");
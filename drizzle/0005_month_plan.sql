CREATE TABLE "month_check" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"month" text NOT NULL,
	"item" text NOT NULL,
	"done_by" text,
	"done_by_name" text NOT NULL,
	"done_at" timestamp with time zone DEFAULT now() NOT NULL,
	"demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "month_plan" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"month" text NOT NULL,
	"amount" numeric(24, 8) NOT NULL,
	"lines" jsonb NOT NULL,
	"note" text,
	"validated_by" text,
	"validated_by_name" text NOT NULL,
	"validated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "household" ADD COLUMN "plan_minimums" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "month_check" ADD CONSTRAINT "month_check_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "month_plan" ADD CONSTRAINT "month_plan_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "month_check_idx" ON "month_check" USING btree ("household_id","month","item");--> statement-breakpoint
CREATE UNIQUE INDEX "month_plan_household_month_idx" ON "month_plan" USING btree ("household_id","month");
CREATE TABLE "news_item" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"instrument_id" text,
	"title" text NOT NULL,
	"url" text,
	"source" text,
	"published_on" date,
	"category" text DEFAULT 'autre' NOT NULL,
	"summary" text,
	"pinned" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'autre' NOT NULL,
	"routes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"licence_ref" text,
	"licence_checked_on" date,
	"website" text,
	"general_email" text,
	"phone" text,
	"client_ref" text,
	"notes" text,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_contact" (
	"id" text PRIMARY KEY NOT NULL,
	"provider_id" text NOT NULL,
	"name" text NOT NULL,
	"role" text,
	"email" text,
	"phone" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "instrument" ADD COLUMN "info_url" text;--> statement-breakpoint
ALTER TABLE "invest_account" ADD COLUMN "provider_id" text;--> statement-breakpoint
ALTER TABLE "news_item" ADD CONSTRAINT "news_item_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_item" ADD CONSTRAINT "news_item_instrument_id_instrument_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."instrument"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_item" ADD CONSTRAINT "news_item_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider" ADD CONSTRAINT "provider_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_contact" ADD CONSTRAINT "provider_contact_provider_id_provider_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "news_household_idx" ON "news_item" USING btree ("household_id","published_on");--> statement-breakpoint
CREATE INDEX "provider_household_idx" ON "provider" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "provider_contact_provider_idx" ON "provider_contact" USING btree ("provider_id");
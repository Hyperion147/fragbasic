-- Affiliate offers, store partner settings, and outbound click logging.
-- Idempotent so `npm run db:migrate` can be re-run safely on production Supabase.
DO $$ BEGIN
  CREATE TYPE "public"."affiliate_product_type" AS ENUM('iem', 'mousepad', 'skate');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."affiliate_region" AS ENUM('IN', 'GLOBAL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_type" "affiliate_product_type" NOT NULL,
	"product_slug" text NOT NULL,
	"region" "affiliate_region" NOT NULL,
	"store_name" text NOT NULL,
	"affiliate_url" text NOT NULL,
	"coupon_code" text,
	"price_amount" numeric(12, 2),
	"currency" text,
	"priority" integer DEFAULT 100 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "affiliate_offers_https_url" CHECK ("affiliate_url" LIKE 'https://%'),
	CONSTRAINT "affiliate_offers_country_currency" CHECK ("currency" IS NULL OR "currency" ~ '^[A-Z]{3}$')
);--> statement-breakpoint
ALTER TABLE "affiliate_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "affiliate_store_settings" (
	"store_name" text PRIMARY KEY NOT NULL,
	"region" "affiliate_region" NOT NULL,
	"currency" text NOT NULL,
	"affiliate_param_name" text,
	"affiliate_param_value" text,
	"default_coupon_code" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "affiliate_store_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "outbound_clicks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"product_type" "affiliate_product_type" NOT NULL,
	"product_slug" text NOT NULL,
	"store_name" text NOT NULL,
	"country" text,
	"source_path" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outbound_clicks_country_iso" CHECK ("country" IS NULL OR "country" ~ '^[A-Z]{2}$')
);--> statement-breakpoint
ALTER TABLE "outbound_clicks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "outbound_clicks" ADD CONSTRAINT "outbound_clicks_offer_id_affiliate_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."affiliate_offers"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_offers_product_idx" ON "affiliate_offers" USING btree ("product_type","product_slug");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_offers_store_name_idx" ON "affiliate_offers" USING btree ("store_name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "affiliate_offers_active_idx" ON "affiliate_offers" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbound_clicks_offer_id_idx" ON "outbound_clicks" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbound_clicks_created_at_idx" ON "outbound_clicks" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbound_clicks_store_name_idx" ON "outbound_clicks" USING btree ("store_name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "outbound_clicks_product_idx" ON "outbound_clicks" USING btree ("product_type","product_slug");--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE
  "public"."affiliate_offers",
  "public"."affiliate_store_settings",
  "public"."outbound_clicks"
FROM PUBLIC, anon, authenticated;

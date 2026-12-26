-- Add US/UK/EU/CA affiliate regions without rewriting existing IN/GLOBAL rows.
-- Idempotent so `npm run db:migrate` can be re-run safely on production Supabase.
ALTER TYPE "public"."affiliate_region" ADD VALUE IF NOT EXISTS 'US';--> statement-breakpoint
ALTER TYPE "public"."affiliate_region" ADD VALUE IF NOT EXISTS 'UK';--> statement-breakpoint
ALTER TYPE "public"."affiliate_region" ADD VALUE IF NOT EXISTS 'EU';--> statement-breakpoint
ALTER TYPE "public"."affiliate_region" ADD VALUE IF NOT EXISTS 'CA';

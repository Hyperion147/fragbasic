ALTER TABLE "best_pages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "comparisons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "glasspads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "guides" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "iems" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mouse_skates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mousepads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE
  "public"."best_pages",
  "public"."comparisons",
  "public"."glasspads",
  "public"."guides",
  "public"."iems",
  "public"."mouse_skates",
  "public"."mousepads"
FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE
  "public"."accounts",
  "public"."setups",
  "public"."setup_items",
  "public"."gear_models"
FROM PUBLIC, anon, authenticated;--> statement-breakpoint
GRANT SELECT ON TABLE
  "public"."accounts",
  "public"."setups",
  "public"."setup_items",
  "public"."gear_models"
TO anon;--> statement-breakpoint
GRANT SELECT, UPDATE ON TABLE "public"."accounts" TO authenticated;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."setups", "public"."setup_items" TO authenticated;--> statement-breakpoint
GRANT SELECT ON TABLE "public"."gear_models" TO authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION "public"."create_account_for_auth_user"() FROM PUBLIC, anon, authenticated;

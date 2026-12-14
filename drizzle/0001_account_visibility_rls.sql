ALTER POLICY "setups_select_visible" ON "public"."setups" USING (
    (SELECT auth.uid()) = "setups"."user_id" OR (
        "setups"."visibility" = 'public' AND EXISTS (
            SELECT 1 FROM "public"."accounts" AS account
            WHERE account.id = "setups"."user_id" AND account.visibility = 'public'
        )
    )
);
--> statement-breakpoint
ALTER POLICY "setup_items_select_visible" ON "public"."setup_items" USING (
    EXISTS (
        SELECT 1 FROM "public"."setups" AS setup
        WHERE setup.id = "setup_items"."setup_id"
    )
);

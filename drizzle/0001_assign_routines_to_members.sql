ALTER TABLE "routine_items" ADD COLUMN "family_id" text;--> statement-breakpoint
ALTER TABLE "routine_items" ADD COLUMN "owner_type" "owner_type" DEFAULT 'child' NOT NULL;--> statement-breakpoint
ALTER TABLE "routine_items" ADD COLUMN "owner_id" text;--> statement-breakpoint
UPDATE "routine_items" ri SET "family_id" = c."family_id", "owner_id" = ri."child_id" FROM "children" c WHERE c."id" = ri."child_id";--> statement-breakpoint
ALTER TABLE "routine_items" ALTER COLUMN "family_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "routine_items" ADD CONSTRAINT "routine_items_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_items" DROP CONSTRAINT "routine_items_child_id_children_id_fk";--> statement-breakpoint
ALTER TABLE "routine_items" DROP COLUMN "child_id";

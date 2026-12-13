CREATE TYPE "public"."expense_category" AS ENUM('GROCERIES', 'DINING', 'GASOLINE', 'PERSONAL', 'ENTERTAINMENT');--> statement-breakpoint
CREATE TABLE "category_budgets" (
	"id" text PRIMARY KEY NOT NULL,
	"family_id" text NOT NULL,
	"category" "expense_category" NOT NULL,
	"week_start" text NOT NULL,
	"limit_cents" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"family_id" text NOT NULL,
	"owner_id" text,
	"amount_cents" integer NOT NULL,
	"category" "expense_category" NOT NULL,
	"merchant" text,
	"spent_on" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "category_budgets" ADD CONSTRAINT "category_budgets_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_owner_id_members_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "category_budgets_family_category_week_idx" ON "category_budgets" USING btree ("family_id","category","week_start");--> statement-breakpoint
CREATE INDEX "expenses_family_spent_on_idx" ON "expenses" USING btree ("family_id","spent_on");
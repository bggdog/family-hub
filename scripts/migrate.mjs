/**
 * Applies schema changes before the app is built, so a deploy carries its own
 * migration instead of needing someone to paste SQL into a database console.
 *
 * Every statement is written to be safe to run again, because this runs on
 * every build. Neon is reached over HTTPS rather than a Postgres socket, which
 * is what build environments reliably allow.
 */
import { neon } from "@neondatabase/serverless";

const statements = [
  // --- Budget (folded in from Abide) ---
  `CREATE TYPE "public"."expense_category" AS ENUM('GROCERIES', 'DINING', 'GASOLINE', 'PERSONAL', 'ENTERTAINMENT')`,

  `CREATE TABLE IF NOT EXISTS "expenses" (
     "id" text PRIMARY KEY NOT NULL,
     "family_id" text NOT NULL REFERENCES "public"."families"("id") ON DELETE cascade,
     "owner_id" text REFERENCES "public"."members"("id") ON DELETE set null,
     "amount_cents" integer NOT NULL,
     "category" "public"."expense_category" NOT NULL,
     "merchant" text,
     "spent_on" text NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     "updated_at" timestamp DEFAULT now() NOT NULL
   )`,

  `CREATE TABLE IF NOT EXISTS "category_budgets" (
     "id" text PRIMARY KEY NOT NULL,
     "family_id" text NOT NULL REFERENCES "public"."families"("id") ON DELETE cascade,
     "category" "public"."expense_category" NOT NULL,
     "week_start" text NOT NULL,
     "limit_cents" integer NOT NULL,
     "created_at" timestamp DEFAULT now() NOT NULL,
     "updated_at" timestamp DEFAULT now() NOT NULL
   )`,

  `CREATE INDEX IF NOT EXISTS "expenses_family_spent_on_idx" ON "expenses" ("family_id", "spent_on")`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "category_budgets_family_category_week_idx"
     ON "category_budgets" ("family_id", "category", "week_start")`,

  // --- Scheduled and recurring tasks ---
  `CREATE TYPE "public"."task_freq" AS ENUM('daily', 'weekdays', 'weekly', 'biweekly', 'monthly')`,

  `ALTER TABLE "todos" ADD COLUMN IF NOT EXISTS "due_date" text`,
  `ALTER TABLE "todos" ADD COLUMN IF NOT EXISTS "due_time" text`,

  `CREATE TABLE IF NOT EXISTS "task_series" (
     "id" text PRIMARY KEY NOT NULL,
     "family_id" text NOT NULL REFERENCES "public"."families"("id") ON DELETE cascade,
     "owner_type" "public"."owner_type" DEFAULT 'family' NOT NULL,
     "owner_id" text,
     "label" text NOT NULL,
     "freq" "public"."task_freq" NOT NULL,
     "start_date" text NOT NULL,
     "end_date" text,
     "due_time" text,
     "created_at" timestamp DEFAULT now() NOT NULL,
     "updated_at" timestamp DEFAULT now() NOT NULL
   )`,

  `CREATE TABLE IF NOT EXISTS "task_completions" (
     "id" text PRIMARY KEY NOT NULL,
     "family_id" text NOT NULL REFERENCES "public"."families"("id") ON DELETE cascade,
     "series_id" text NOT NULL REFERENCES "public"."task_series"("id") ON DELETE cascade,
     "occurrence_date" text NOT NULL,
     "completed_by" text REFERENCES "public"."members"("id") ON DELETE set null,
     "created_at" timestamp DEFAULT now() NOT NULL
   )`,

  `CREATE INDEX IF NOT EXISTS "task_series_family_idx" ON "task_series" ("family_id")`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "task_completions_series_date_idx"
     ON "task_completions" ("series_id", "occurrence_date")`,

  `CREATE INDEX IF NOT EXISTS "todos_family_due_date_idx" ON "todos" ("family_id", "due_date")`,

  // --- Repeats on chosen days of the week ---
  `ALTER TYPE "public"."task_freq" ADD VALUE IF NOT EXISTS 'custom'`,
  `ALTER TABLE "task_series" ADD COLUMN IF NOT EXISTS "by_weekdays" text`,
];

const url = process.env.DATABASE_URL;

if (!url) {
  // Local builds without a database should still work; a deploy always has one.
  console.warn("[migrate] DATABASE_URL is not set — skipping migrations.");
  process.exit(0);
}

const sql = neon(url);

/** Re-running DDL that is already in place is success, not failure. */
function isAlreadyApplied(error) {
  return /already exists/i.test(String(error?.message ?? error));
}

for (const [index, statement] of statements.entries()) {
  const label = `${index + 1}/${statements.length}`;
  try {
    // `neon()` returns a tagged-template function; a plain call has to go
    // through .query, which is also the only form that takes raw DDL.
    await sql.query(statement);
    console.log(`[migrate] ${label} ok`);
  } catch (error) {
    if (isAlreadyApplied(error)) {
      console.log(`[migrate] ${label} already applied`);
      continue;
    }
    console.error(`[migrate] ${label} failed:\n${statement}\n`, error);
    process.exit(1);
  }
}

console.log("[migrate] schema is up to date");

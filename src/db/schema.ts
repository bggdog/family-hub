import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";

const id = () => text("id").primaryKey().$defaultFn(() => nanoid());

export const ownerTypeEnum = pgEnum("owner_type", ["family", "member", "child"]);

/** How often a repeating task comes round. */
export const taskFreqEnum = pgEnum("task_freq", [
  "daily",
  "weekdays",
  "weekly",
  "biweekly",
  "monthly",
  "custom",
]);

export const expenseCategoryEnum = pgEnum("expense_category", [
  "GROCERIES",
  "DINING",
  "GASOLINE",
  "PERSONAL",
  "ENTERTAINMENT",
]);

export const families = pgTable("families", {
  id: id(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const members = pgTable("members", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  color: text("color").notNull().default("#6D93B8"),
  role: text("role").notNull().default("Parent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const children = pgTable("children", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").notNull().default("#E8B454"),
  birthday: text("birthday"),
  notes: text("notes"),
  sortOrder: text("sort_order").notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const routineItems = pgTable("routine_items", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  ownerType: ownerTypeEnum("owner_type").notNull().default("child"),
  ownerId: text("owner_id"), // member.id or children.id
  time: text("time").notNull(),
  icon: text("icon").notNull().default("⭐"),
  title: text("title").notNull(),
  note: text("note"),
  sortOrder: text("sort_order").notNull().default("0"),
});

export const events = pgTable("events", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  time: text("time"), // display string, e.g. "4:30 PM"
  ownerType: ownerTypeEnum("owner_type").notNull().default("family"),
  ownerId: text("owner_id"), // member.id or children.id, null when ownerType = family
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * One logged purchase. `ownerId` names the member who spent it; null means it
 * was logged for the whole family and is split evenly when a single member's
 * budget is viewed on its own.
 */
export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
    ownerId: text("owner_id").references(() => members.id, { onDelete: "set null" }),
    amountCents: integer("amount_cents").notNull(),
    category: expenseCategoryEnum("category").notNull(),
    merchant: text("merchant"),
    spentOn: text("spent_on").notNull(), // YYYY-MM-DD
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("expenses_family_spent_on_idx").on(table.familyId, table.spentOn),
  ],
);

/**
 * One row records "from this week onward, this category's weekly limit is
 * limitCents". Resolving a week means taking, per category, the newest row
 * whose weekStart is on or before that week; weeks earlier than any row fall
 * back to the defaults in src/lib/budget/categories.ts.
 */
export const categoryBudgets = pgTable(
  "category_budgets",
  {
    id: id(),
    familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
    category: expenseCategoryEnum("category").notNull(),
    weekStart: text("week_start").notNull(), // YYYY-MM-DD, a Sunday
    limitCents: integer("limit_cents").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("category_budgets_family_category_week_idx").on(
      table.familyId,
      table.category,
      table.weekStart,
    ),
  ],
);

/**
 * A one-off task. With a `dueDate` it also appears on the calendar; without
 * one it just sits on the owner's list. Repeating work lives in `taskSeries`
 * instead, so that checking off one occurrence cannot affect the others.
 */
export const todos = pgTable(
  "todos",
  {
    id: id(),
    familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    done: boolean("done").notNull().default(false),
    ownerType: ownerTypeEnum("owner_type").notNull().default("family"),
    ownerId: text("owner_id"),
    dueDate: text("due_date"), // YYYY-MM-DD
    dueTime: text("due_time"), // HH:MM
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("todos_family_due_date_idx").on(table.familyId, table.dueDate)],
);

/**
 * A repeating task: the rule, not the occurrences. Dates are worked out when
 * a range is displayed, so a series never fills the table with rows nobody has
 * looked at yet, and changing the rule rewrites the future automatically.
 */
export const taskSeries = pgTable(
  "task_series",
  {
    id: id(),
    familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
    ownerType: ownerTypeEnum("owner_type").notNull().default("family"),
    ownerId: text("owner_id"),
    label: text("label").notNull(),
    freq: taskFreqEnum("freq").notNull(),
    /** Days of the week a "custom" rule falls on, as "1,3" with 0 = Sunday. */
    byWeekdays: text("by_weekdays"),
    startDate: text("start_date").notNull(), // YYYY-MM-DD, the first occurrence
    endDate: text("end_date"), // optional last date, inclusive
    dueTime: text("due_time"), // HH:MM
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("task_series_family_idx").on(table.familyId)],
);

/**
 * One row per occurrence that has been ticked off. Absence means "not done",
 * which keeps the history of which Tuesdays were missed.
 */
export const taskCompletions = pgTable(
  "task_completions",
  {
    id: id(),
    familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
    seriesId: text("series_id").notNull().references(() => taskSeries.id, { onDelete: "cascade" }),
    occurrenceDate: text("occurrence_date").notNull(), // YYYY-MM-DD
    completedBy: text("completed_by").references(() => members.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("task_completions_series_date_idx").on(
      table.seriesId,
      table.occurrenceDate,
    ),
  ],
);

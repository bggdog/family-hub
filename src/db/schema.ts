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

export const todos = pgTable("todos", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  done: boolean("done").notNull().default(false),
  ownerType: ownerTypeEnum("owner_type").notNull().default("family"),
  ownerId: text("owner_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

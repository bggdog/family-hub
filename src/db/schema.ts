import { pgTable, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";

const id = () => text("id").primaryKey().$defaultFn(() => nanoid());

export const ownerTypeEnum = pgEnum("owner_type", ["family", "member", "child"]);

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

export const todos = pgTable("todos", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  done: boolean("done").notNull().default(false),
  ownerType: ownerTypeEnum("owner_type").notNull().default("family"),
  ownerId: text("owner_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

import {
  pgTable, serial, text, integer, timestamp, jsonb, boolean, real,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  university: text("university").notNull().default(""),
  fieldOfStudy: text("field_of_study").notNull().default(""),
  resetCodeHash: text("reset_code_hash"),
  resetExpiresAt: timestamp("reset_expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull().default(0),
  pageCount: integer("page_count").notNull().default(1),
  wordCount: integer("word_count").notNull().default(0),
  subject: text("subject").notNull().default("Lecture"),
  sourceKind: text("source_kind").notNull().default("pdf"), // pdf | paste | sample
  extractedText: text("extracted_text").notNull(),
  processingStatus: text("processing_status").notNull().default("ready"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** type: summary_quick | summary_detailed | summary_exam | mcqs | flashcards | short_questions */
export const materials = pgTable("materials", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  content: jsonb("content").notNull(),
  engine: text("engine").notNull().default("built-in"), // gemini | built-in
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  incorrectAnswers: integer("incorrect_answers").notNull(),
  percentage: real("percentage").notNull(),
  durationSec: integer("duration_sec").notNull().default(0),
  answers: jsonb("answers").notNull().default([]),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
});

export const cardProgress = pgTable("card_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  materialId: integer("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  cardKey: text("card_key").notNull(),
  status: text("status").notNull(), // understood | revision
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  label: text("label").notNull(),
  documentId: integer("document_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const savedNotes = pgTable("saved_notes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  body: text("body").notNull().default(""),
  pinned: boolean("pinned").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

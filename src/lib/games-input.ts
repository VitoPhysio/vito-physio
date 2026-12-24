import { z } from "zod";
import { GAME_TYPES } from "./games";
const questionInput = z.object({
  id: z.string().uuid().optional(),
  questionType: z.enum(GAME_TYPES),
  prompt: z.string().trim().min(3).max(2000),
  explanation: z.string().trim().max(5000).default(""),
  points: z.number().int().min(0).max(100).default(10),
  mediaPath: z.string().max(500).nullable().optional(),
  content: z.object({
    options: z.array(z.string().trim().min(1)).default([]),
    correct: z.union([z.string(), z.array(z.string())]).optional(),
    accepted: z.array(z.string()).default([]),
    pairs: z.array(z.object({ left: z.string().trim().min(1), right: z.string().trim().min(1) })).default([]),
  }),
}).superRefine((question, ctx) => {
  const { questionType, content } = question;
  const add = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
  if (["multiple_choice", "multiple_select", "image_identification", "scenario"].includes(questionType)) {
    if (content.options.length < 2) add("Add at least two answer choices.");
    const correct = Array.isArray(content.correct) ? content.correct : [content.correct];
    if (!correct.filter(Boolean).length) add("Choose the correct answer.");
    if (correct.some((answer) => answer && !content.options.includes(answer))) add("Correct answers must come from the choices.");
  }
  if (questionType === "multiple_select" && (!Array.isArray(content.correct) || content.correct.length < 1)) add("Choose at least one correct answer.");
  if (questionType === "true_false" && content.correct !== "True" && content.correct !== "False") add("Choose True or False as the answer.");
  if (questionType === "matching" && content.pairs.length < 2) add("Add at least two matching pairs.");
  if (questionType === "ordering" && content.options.length < 2) add("Add at least two steps in their correct order.");
  if (questionType === "fill_blank" && (typeof content.correct !== "string" || !content.correct.trim())) add("Add the accepted answer.");
});

export const gameInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(3000),
  category: z.string().trim().min(2).max(100),
  gameType: z.enum(GAME_TYPES),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  instructions: z.string().trim().min(10).max(3000),
  xpReward: z.number().int().min(0).max(1000),
  timeLimitSeconds: z.number().int().min(10).max(7200).nullable().optional(),
  healthRelated: z.boolean(),
  status: z.enum(["draft", "in_review", "archived"]),
  coverPath: z.string().max(500).nullable().optional(),
  authorName: z.string().trim().max(160).nullable().optional(),
  version: z.string().trim().min(1).max(30),
  referencesText: z.string().trim().max(5000).nullable().optional(),
  questions: z.array(questionInput).max(100),
});

const lessonInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(180),
  content: z.string().max(30000).default(""),
  keyPoints: z.array(z.string().trim().min(1)).max(20).default([]),
  mediaPath: z.string().max(500).nullable().optional(),
  mediaKind: z.enum(["image", "video", "document"]).nullable().optional(),
  resourcePath: z.string().max(500).nullable().optional(),
  referencesText: z.string().max(5000).nullable().optional(),
  durationMinutes: z.number().int().min(1).max(600).nullable().optional(),
});
const moduleInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(180),
  description: z.string().max(3000).default(""),
  lessons: z.array(lessonInput).max(50).default([]),
});
export const courseInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(180),
  summary: z.string().trim().min(10).max(1000),
  description: z.string().max(10000).default(""),
  category: z.string().trim().min(2).max(100),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  passMark: z.number().int().min(0).max(100),
  xpReward: z.number().int().min(0).max(2000),
  healthRelated: z.boolean(),
  status: z.enum(["draft", "in_review", "archived"]),
  coverPath: z.string().max(500).nullable().optional(),
  finalGameId: z.string().uuid().nullable().optional(),
  authorName: z.string().trim().max(160).nullable().optional(),
  version: z.string().trim().min(1).max(30),
  referencesText: z.string().max(5000).nullable().optional(),
  modules: z.array(moduleInput).max(50),
});

export type GameDraft = z.output<typeof gameInput>;
export type CourseDraft = z.output<typeof courseInput>;

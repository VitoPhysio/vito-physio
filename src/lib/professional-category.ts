import { z } from "zod";

export const PROFESSIONAL_CATEGORIES = [
  "Sports physician",
  "Physiotherapist",
  "Orthopaedic specialist",
  "General medical practitioner",
  "Sports healthcare professional",
] as const;

export const professionalCategoryInput = z.enum(PROFESSIONAL_CATEGORIES, {
  errorMap: () => ({ message: "Choose your professional category." }),
});
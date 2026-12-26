export const GAME_TYPES = [
  "multiple_choice",
  "multiple_select",
  "true_false",
  "image_identification",
  "matching",
  "ordering",
  "scenario",
  "fill_blank",
  "flashcard",
] as const;

export type GameType = (typeof GAME_TYPES)[number];
export type ContentStatus = "draft" | "in_review" | "published" | "archived";
export type GameAdminRole = "content_manager" | "clinical_reviewer" | "analyst";

export type QuestionContent = {
  options?: string[];
  rightOptions?: string[];
  correct?: string | string[];
  accepted?: string[];
  pairs?: { left: string; right: string }[];
};

export type GameQuestion = {
  id: string;
  game_id: string;
  sort_order: number;
  question_type: GameType;
  prompt: string;
  explanation: string;
  points: number;
  content: QuestionContent;
  media_path: string | null;
};

export type PublicGameQuestion = Omit<GameQuestion, "explanation" | "content"> & {
  content: Pick<QuestionContent, "options" | "rightOptions">;
  mediaUrl: string | null;
};

export type GameSummary = {
  id: string;
  updated_at: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  game_type: GameType;
  difficulty: "beginner" | "intermediate" | "advanced";
  instructions: string;
  xp_reward: number;
  time_limit_seconds: number | null;
  health_related: boolean;
  status: ContentStatus;
  cover_path: string | null;
  author_name: string | null;
  clinical_reviewer_id: string | null;
  clinical_reviewer_name: string | null;
  reviewed_at: string | null;
  next_review_at: string | null;
  published_at: string | null;
  version: string;
  references_text: string | null;
};

export type CourseSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  pass_mark: number;
  xp_reward: number;
  health_related: boolean;
  status: ContentStatus;
  cover_path: string | null;
  final_game_id: string | null;
  author_name: string | null;
  clinical_reviewer_id: string | null;
  clinical_reviewer_name: string | null;
  reviewed_at: string | null;
  next_review_at: string | null;
  published_at: string | null;
  version: string;
  references_text: string | null;
};

export type AnswerFeedback = {
  earned: number;
  correct: boolean;
  correctAnswer: string | string[] | Record<string, string>;
};

const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

function hash(value: string) {
  let result = 7;
  for (const character of value) result = (result * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(result);
}

export function deterministicShuffle(values: string[], seed: string) {
  return values
    .map((value, index) => ({ value, order: hash(`${seed}:${index}:${value}`) }))
    .sort((a, b) => a.order - b.order)
    .map(({ value }) => value);
}

/** Removes every answer key before a question leaves the server. */
export function toPublicQuestion(question: GameQuestion, mediaUrl: string | null = null): PublicGameQuestion {
  const { content } = question;
  if (question.question_type === "matching") {
    return {
      ...question,
      explanation: undefined as never,
      content: {
        options: (content.pairs ?? []).map((pair) => pair.left),
        rightOptions: deterministicShuffle((content.pairs ?? []).map((pair) => pair.right), question.id),
      },
      mediaUrl,
    } as PublicGameQuestion;
  }
  if (question.question_type === "ordering") {
    return {
      ...question,
      explanation: undefined as never,
      content: { options: deterministicShuffle(content.options ?? [], question.id) },
      mediaUrl,
    } as PublicGameQuestion;
  }
  return {
    ...question,
    explanation: undefined as never,
    content: { options: question.question_type === "true_false" ? ["True", "False"] : (content.options ?? []) },
    mediaUrl,
  } as PublicGameQuestion;
}

export function correctAnswerFor(question: GameQuestion): string | string[] | Record<string, string> {
  if (question.question_type === "matching") {
    return Object.fromEntries((question.content.pairs ?? []).map((pair) => [pair.left, pair.right]));
  }
  if (question.question_type === "ordering") return question.content.options ?? [];
  if (question.question_type === "flashcard") return "Revealed";
  return question.content.correct ?? "";
}

export function scoreAnswer(question: GameQuestion, answer: unknown): AnswerFeedback {
  const correctAnswer = correctAnswerFor(question);
  let correct = false;
  let earned = 0;

  if (question.question_type === "flashcard") {
    correct = answer === true;
  } else if (question.question_type === "matching") {
    const pairs = question.content.pairs ?? [];
    const answers = typeof answer === "object" && answer !== null ? answer as Record<string, unknown> : {};
    const matches = pairs.filter((pair) => normalise(String(answers[pair.left] ?? "")) === normalise(pair.right)).length;
    earned = pairs.length ? Math.round((matches / pairs.length) * question.points) : 0;
    correct = pairs.length > 0 && matches === pairs.length;
  } else if (question.question_type === "ordering") {
    const expected = question.content.options ?? [];
    const actual = Array.isArray(answer) ? answer.map(String) : [];
    correct = expected.length === actual.length && expected.every((item, index) => normalise(item) === normalise(actual[index] ?? ""));
  } else if (question.question_type === "multiple_select") {
    const expected = new Set((Array.isArray(question.content.correct) ? question.content.correct : []).map(normalise));
    const actual = new Set((Array.isArray(answer) ? answer : []).map(String).map(normalise));
    correct = expected.size === actual.size && [...expected].every((item) => actual.has(item));
  } else if (question.question_type === "fill_blank") {
    const accepted = [question.content.correct, ...(question.content.accepted ?? [])]
      .flat()
      .filter((value): value is string => typeof value === "string")
      .map(normalise);
    correct = typeof answer === "string" && accepted.includes(normalise(answer));
  } else {
    const expected = Array.isArray(question.content.correct) ? question.content.correct[0] : question.content.correct;
    correct = typeof answer === "string" && typeof expected === "string" && normalise(answer) === normalise(expected);
  }

  if (question.question_type !== "matching") earned = correct ? question.points : 0;
  return { earned, correct, correctAnswer };
}

export function xpForAttempt(gameXp: number, percentage: number, alreadyRewarded: boolean) {
  if (alreadyRewarded) return 0;
  return Math.round(gameXp * Math.min(100, Math.max(0, percentage)) / 100);
}

export function levelForXp(xp: number) {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 300) + 1;
  const titles = ["Sports Rookie", "Sports Explorer", "Sports Scholar", "Sports Mentor", "VITO Champion"];
  return {
    xp: safeXp,
    level,
    title: titles[Math.min(level - 1, titles.length - 1)] ?? "VITO Champion",
    currentLevelXp: safeXp % 300,
    nextLevelXp: 300 - (safeXp % 300),
  };
}

export function duplicateContentTitle(title: string, maxLength = 160) {
  const suffix = " (Copy)";
  const stem = title.trim().slice(0, Math.max(1, maxLength - suffix.length)).trimEnd();
  return `${stem}${suffix}`;
}

/** Delete only unused drafts/archives; learning history and course references must be preserved. */
export function contentRemovalBlockReason({
  status,
  learningRecords,
  references = 0,
}: {
  status: ContentStatus;
  learningRecords: number;
  references?: number;
}) {
  if (learningRecords > 0) return "Learning history exists. Archive this content instead of deleting it.";
  if (references > 0) return "This game is used as a course assessment. Choose another assessment first.";
  if (status !== "draft" && status !== "archived") return "Archive this content before deleting it.";
  return null;
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function formatCorrectAnswer(value: unknown) {
  if (Array.isArray(value)) return value.join(" → ");
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).map(([left, right]) => `${left}: ${String(right)}`).join(" · ");
  }
  return String(value ?? "");
}

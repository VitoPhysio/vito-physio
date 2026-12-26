import { gameInput, courseInput, type GameDraft, type CourseDraft } from "./games-input";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  GAME_TYPES,
  levelForXp,
  scoreAnswer,
  slugify,
  toPublicQuestion,
  xpForAttempt,
  duplicateContentTitle,
  contentRemovalBlockReason,
  type GameAdminRole,
  type GameQuestion,
  type GameSummary,
  type PublicGameQuestion,
} from "@/lib/games";

type AuthContext = { supabase: any; userId: string };
type Permission = "admin" | "content" | "review" | "analyse";

async function gamesPermissions(context: AuthContext) {
  const [admin, content, review, analyse, superAdmin] = await Promise.all([
    context.supabase.rpc("games_can_admin", { _user_id: context.userId }),
    context.supabase.rpc("games_can_content", { _user_id: context.userId }),
    context.supabase.rpc("games_can_review", { _user_id: context.userId }),
    context.supabase.rpc("games_can_analyse", { _user_id: context.userId }),
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" }),
  ]);
  return {
    admin: Boolean(admin.data),
    content: Boolean(content.data),
    review: Boolean(review.data),
    analyse: Boolean(analyse.data),
    superAdmin: Boolean(superAdmin.data),
  };
}

async function requirePermission(context: AuthContext, permission: Permission) {
  const permissions = await gamesPermissions(context);
  if (!permissions[permission]) throw new Error("You do not have permission for this Games workspace action.");
  return permissions;
}

function throwIf(error: { message?: string } | null, fallback: string) {
  if (error) throw new Error(fallback);
}

async function signMedia(admin: any, path: string | null) {
  if (!path) return null;
  const { data, error } = await admin.storage.from("games-media").createSignedUrl(path, 60 * 30);
  if (error) return null;
  return data.signedUrl;
}

const answerSchema = z.record(z.string(), z.union([z.string(), z.boolean(), z.array(z.string()), z.record(z.string(), z.string())]));
const idSchema = z.object({ id: z.string().uuid() });
const contentStatusSchema = z.enum(["draft", "in_review", "published", "archived"]);

export const getGamesOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as AuthContext;
    const today = new Date().toISOString().slice(0, 10);
    const [games, courses, progress, recent, completions, challenge] = await Promise.all([
      ctx.supabase.from("games").select("*").order("category").order("title"),
      ctx.supabase.from("courses").select("*").order("title"),
      ctx.supabase.rpc("games_my_progress"),
      ctx.supabase.from("game_attempts").select("id, game_id, challenge_id, course_id, score, max_score, percentage, xp_earned, completed_at").order("completed_at", { ascending: false }).limit(12),
      ctx.supabase.from("course_completions").select("id, course_id, badge_name, completed_at"),
      ctx.supabase.from("game_challenges").select("*").eq("challenge_date", today).eq("status", "published").maybeSingle(),
    ]);
    for (const result of [games, courses, recent, completions, challenge]) throwIf(result.error, "Games could not be loaded. Please try again.");
    if (progress.error) throw new Error("Your Games progress could not be loaded.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const leaderboard = await supabaseAdmin.rpc("games_leaderboard", { _limit: 10 });
    if (leaderboard.error) throw new Error("The leaderboard could not be loaded.");
    const progressRow = progress.data?.[0] ?? { total_xp: 0, completed_games: 0 };
    const daily = challenge.data;
    return {
      games: (games.data ?? []) as GameSummary[],
      courses: courses.data ?? [],
      profile: {
        ...levelForXp(Number(progressRow.total_xp ?? 0)),
        completedGames: Number(progressRow.completed_games ?? 0),
        badges: (completions.data ?? []).length,
      },
      recent: recent.data ?? [],
      completions: completions.data ?? [],
      dailyChallenge: daily ? {
        ...daily,
        game: (games.data ?? []).find((game: GameSummary) => game.id === daily.game_id) ?? null,
        completed: (recent.data ?? []).some((attempt: { challenge_id: string | null }) => attempt.challenge_id === daily.id),
      } : null,
      leaderboard: (leaderboard.data ?? []).map((row: { user_id: string; total_xp: number; display_alias: string }) => ({
        ...row,
        isMe: row.user_id === ctx.userId,
        total_xp: Number(row.total_xp),
      })),
    };
  });

async function loadPlayableGame(context: AuthContext, gameId: string, allowPreview = true) {
  const { data: game, error } = await context.supabase.from("games").select("*").eq("id", gameId).maybeSingle();
  if (error || !game) throw new Error("This game could not be found.");
  if (game.status !== "published") {
    if (!allowPreview) throw new Error("This game is not published yet.");
    const permissions = await gamesPermissions(context);
    if (!permissions.content && !permissions.review) throw new Error("This game is still being reviewed.");
  }
  return game as GameSummary;
}

export const getGameDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const game = await loadPlayableGame(ctx, data.id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: rawQuestions, error }, attempts] = await Promise.all([
      supabaseAdmin.from("game_questions").select("*").eq("game_id", game.id).order("sort_order"),
      ctx.supabase.from("game_attempts").select("id, score, max_score, percentage, xp_earned, completed_at").eq("game_id", game.id).order("completed_at", { ascending: false }).limit(10),
    ]);
    if (error) throw new Error("Questions could not be loaded.");
    const questions: PublicGameQuestion[] = [];
    for (const raw of (rawQuestions ?? []) as GameQuestion[]) {
      questions.push(toPublicQuestion(raw, await signMedia(supabaseAdmin, raw.media_path)));
    }
    return {
      game,
      coverUrl: await signMedia(supabaseAdmin, game.cover_path),
      questions,
      attempts: attempts.data ?? [],
      bestPercentage: Math.max(0, ...(attempts.data ?? []).map((attempt: { percentage: number }) => Number(attempt.percentage))),
    };
  });

export const startGameSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const game = await loadPlayableGame(ctx, data.id, false);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = Date.now();
    const duration = (game.time_limit_seconds ?? 3600) * 1000;
    const { data: session, error } = await supabaseAdmin.from("game_sessions").insert({
      user_id: ctx.userId,
      game_id: game.id,
      expires_at: new Date(now + duration).toISOString(),
    }).select("id, started_at, expires_at").single();
    if (error) throw new Error("A game session could not be started. Please try again.");
    return session;
  });

export const checkGameAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { gameId: string; questionId: string; answer: unknown }) => z.object({ gameId: z.string().uuid(), questionId: z.string().uuid(), answer: z.unknown() }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await loadPlayableGame(ctx, data.gameId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: question, error } = await supabaseAdmin.from("game_questions").select("*").eq("id", data.questionId).eq("game_id", data.gameId).maybeSingle();
    if (error || !question) throw new Error("This question is no longer available.");
    return { ...scoreAnswer(question as GameQuestion, data.answer), explanation: question.explanation };
  });

export const submitGameAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    sessionId: z.string().uuid(),
    gameId: z.string().uuid(),
    challengeId: z.string().uuid().nullable().optional(),
    courseId: z.string().uuid().nullable().optional(),
    answers: answerSchema,
  }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const game = await loadPlayableGame(ctx, data.gameId, false);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: session, error: sessionError }, { data: rawQuestions, error: questionError }] = await Promise.all([
      supabaseAdmin.from("game_sessions").select("*").eq("id", data.sessionId).eq("user_id", ctx.userId).eq("game_id", game.id).maybeSingle(),
      supabaseAdmin.from("game_questions").select("*").eq("game_id", game.id).order("sort_order"),
    ]);
    if (sessionError || !session || session.completed_at) throw new Error("This game session is invalid or already submitted. Start again.");
    if (new Date(session.expires_at).getTime() + 15000 < Date.now()) throw new Error("Time is up for this session. Start a new attempt.");
    if (new Date(game.updated_at ?? 0).getTime() > new Date(session.started_at).getTime()) throw new Error("This activity changed during your session. Please start again.");
    if (questionError || !rawQuestions?.length) throw new Error("This game has no published questions yet.");

    const questions = rawQuestions as GameQuestion[];
    const feedback = questions.map((question) => ({ questionId: question.id, ...scoreAnswer(question, data.answers[question.id]), explanation: question.explanation }));
    const score = feedback.reduce((sum, item) => sum + item.earned, 0);
    const maxScore = questions.reduce((sum, question) => sum + question.points, 0);
    const percentage = maxScore ? Math.round((score / maxScore) * 1000) / 10 : 0;
    const [{ data: previousBase }, challengeResult, courseResult, completionResult] = await Promise.all([
      supabaseAdmin.from("game_attempts").select("id").eq("user_id", ctx.userId).eq("game_id", game.id).gt("base_xp", 0).limit(1),
      data.challengeId ? supabaseAdmin.from("game_challenges").select("*").eq("id", data.challengeId).eq("game_id", game.id).eq("challenge_date", new Date().toISOString().slice(0, 10)).eq("status", "published").maybeSingle() : Promise.resolve({ data: null, error: null }),
      data.courseId ? supabaseAdmin.from("courses").select("*").eq("id", data.courseId).eq("final_game_id", game.id).eq("status", "published").maybeSingle() : Promise.resolve({ data: null, error: null }),
      data.courseId ? supabaseAdmin.from("course_completions").select("id").eq("user_id", ctx.userId).eq("course_id", data.courseId).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    if (data.challengeId && !challengeResult.data) throw new Error("This daily challenge is not available today.");
    if (data.courseId && !courseResult.data) throw new Error("This course assessment is not available.");
    const baseXp = xpForAttempt(game.xp_reward, percentage, Boolean(previousBase?.length));
    let bonusXp = 0;
    if (challengeResult.data) {
      const { data: previousChallenge } = await supabaseAdmin.from("game_attempts").select("id").eq("user_id", ctx.userId).eq("challenge_id", data.challengeId!).gt("bonus_xp", 0).limit(1);
      if (!previousChallenge?.length) bonusXp += challengeResult.data.xp_bonus;
    }
    const passedCourse = Boolean(courseResult.data && percentage >= courseResult.data.pass_mark && !completionResult.data);
    if (passedCourse && courseResult.data) bonusXp += courseResult.data.xp_reward;

    const { data: attempt, error: attemptError } = await supabaseAdmin.from("game_attempts").insert({
      user_id: ctx.userId,
      game_id: game.id,
      challenge_id: data.challengeId ?? null,
      course_id: data.courseId ?? null,
      answers: data.answers,
      score,
      max_score: maxScore,
      percentage,
      base_xp: baseXp,
      bonus_xp: bonusXp,
      xp_earned: baseXp + bonusXp,
    }).select("id, score, max_score, percentage, base_xp, bonus_xp, xp_earned, completed_at").single();
    if (attemptError) {
      if (attemptError.code === "23505") throw new Error("A reward for this activity was already recorded. Please return to Games and start again.");
      throw new Error("Your score could not be saved. Please try again.");
    }
    if (passedCourse && courseResult.data) {
      const { error: completionError } = await supabaseAdmin.from("course_completions").insert({
        user_id: ctx.userId,
        course_id: courseResult.data.id,
        attempt_id: attempt.id,
        badge_name: `${courseResult.data.title} completion`,
      });
      if (completionError) throw new Error("Your score was saved, but the course badge needs administrator review.");
    }
    await supabaseAdmin.from("game_sessions").update({ completed_at: new Date().toISOString() }).eq("id", session.id);
    const { data: total } = await ctx.supabase.rpc("games_my_progress");
    return { attempt, feedback, coursePassed: passedCourse, profile: levelForXp(Number(total?.[0]?.total_xp ?? 0)) };
  });

export const getCourseDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const { data: course, error } = await ctx.supabase.from("courses").select("*").eq("id", data.id).maybeSingle();
    if (error || !course) throw new Error("This course could not be found.");
    const [{ data: modules, error: moduleError }, { data: lessons, error: lessonError }, { data: progress }, { data: completion }] = await Promise.all([
      ctx.supabase.from("course_modules").select("*").eq("course_id", course.id).order("sort_order"),
      ctx.supabase.from("course_lessons").select("id, module_id, title, content, key_points, media_path, media_kind, resource_path, references_text, duration_minutes, sort_order").order("sort_order"),
      ctx.supabase.from("course_lesson_progress").select("lesson_id, completed_at"),
      ctx.supabase.from("course_completions").select("id, badge_name, completed_at").eq("course_id", course.id).maybeSingle(),
    ]);
    if (moduleError || lessonError) throw new Error("Course content could not be loaded.");
    const moduleIds = new Set((modules ?? []).map((module: { id: string }) => module.id));
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const lessonRows = [];
    for (const lesson of (lessons ?? []).filter((row: { module_id: string }) => moduleIds.has(row.module_id))) {
      lessonRows.push({
        ...lesson,
        mediaUrl: await signMedia(supabaseAdmin, lesson.media_path),
        resourceUrl: await signMedia(supabaseAdmin, lesson.resource_path),
      });
    }
    return {
      course,
      coverUrl: await signMedia(supabaseAdmin, course.cover_path),
      modules: modules ?? [],
      lessons: lessonRows,
      completedLessonIds: (progress ?? []).map((row: { lesson_id: string }) => row.lesson_id),
      completion: completion ?? null,
    };
  });

export const completeCourseLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ courseId: z.string().uuid(), lessonId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const { data: lesson, error } = await ctx.supabase.from("course_lessons").select("id, course_modules!inner(course_id)").eq("id", data.lessonId).maybeSingle();
    if (error || !lesson || lesson.course_modules?.course_id !== data.courseId) throw new Error("This lesson is not available in the published course.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin.from("course_lesson_progress").upsert({ user_id: ctx.userId, lesson_id: data.lessonId });
    if (saveError) throw new Error("Lesson progress could not be saved.");
    return { ok: true };
  });

export const getGamesAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as AuthContext;
    const permissions = await requirePermission(ctx, "admin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [games, courses, analytics, questions, modules, lessons, challenges, roles] = await Promise.all([
      supabaseAdmin.from("games").select("*").order("updated_at", { ascending: false }),
      supabaseAdmin.from("courses").select("*").order("updated_at", { ascending: false }),
      supabaseAdmin.rpc("games_admin_analytics"),
      permissions.content || permissions.review ? supabaseAdmin.from("game_questions").select("*").order("sort_order") : Promise.resolve({ data: [], error: null }),
      permissions.content || permissions.review ? supabaseAdmin.from("course_modules").select("*").order("sort_order") : Promise.resolve({ data: [], error: null }),
      permissions.content || permissions.review ? supabaseAdmin.from("course_lessons").select("*").order("sort_order") : Promise.resolve({ data: [], error: null }),
      permissions.content ? supabaseAdmin.from("game_challenges").select("*").order("challenge_date", { ascending: false }).limit(90) : Promise.resolve({ data: [], error: null }),
      permissions.superAdmin ? supabaseAdmin.from("game_admin_roles").select("user_id, role, created_at") : Promise.resolve({ data: [], error: null }),
    ]);
    for (const result of [games, courses, analytics, questions, modules, lessons, challenges, roles]) throwIf(result.error, "Games administration data could not be loaded.");
    let team: { user_id: string; role: string; profile: { id: string; full_name: string | null; email: string | null; account_code: string } | null }[] = [];
    if (permissions.superAdmin && roles.data?.length) {
      const { data: profiles } = await supabaseAdmin.from("profiles").select("id, full_name, email, account_code").in("id", roles.data.map((row: { user_id: string }) => row.user_id));
      team = roles.data.map((row: { user_id: string; role: string }) => ({ ...row, profile: profiles?.find((profile: { id: string }) => profile.id === row.user_id) ?? null }));
    }
    return {
      permissions,
      games: games.data ?? [],
      courses: courses.data ?? [],
      questions: questions.data ?? [],
      modules: modules.data ?? [],
      lessons: lessons.data ?? [],
      challenges: challenges.data ?? [],
      team,
      analytics: analytics.data?.[0] ?? { published_games: 0, active_courses: 0, participants: 0, attempts: 0, average_score: null },
    };
  });

export const saveGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: GameDraft) => gameInput.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const gameId = data.id ?? crypto.randomUUID();
    const slug = `${slugify(data.title)}-${gameId.slice(0, 8)}`;
    const { error } = await supabaseAdmin.from("games").upsert({
      id: gameId,
      slug,
      title: data.title,
      description: data.description,
      category: data.category,
      game_type: data.gameType,
      difficulty: data.difficulty,
      instructions: data.instructions,
      xp_reward: data.xpReward,
      time_limit_seconds: data.timeLimitSeconds ?? null,
      health_related: data.healthRelated,
      status: data.status,
      cover_path: data.coverPath ?? null,
      author_name: data.authorName ?? null,
      clinical_reviewer_id: null,
      clinical_reviewer_name: null,
      reviewed_at: null,
      next_review_at: null,
      published_at: null,
      version: data.version,
      references_text: data.referencesText ?? null,
      created_by: ctx.userId,
    });
    if (error) throw new Error("The game could not be saved.");
    const existing = await supabaseAdmin.from("game_questions").select("id").eq("game_id", gameId);
    const questionIds = data.questions.map((question) => question.id ?? crypto.randomUUID());
    for (const [index, id] of (existing.data ?? []).map((row: { id: string }) => row.id).entries()) {
      await supabaseAdmin.from("game_questions").update({ sort_order: index + 1000 }).eq("id", id);
    }
    if (data.questions.length) {
      const { error: questionError } = await supabaseAdmin.from("game_questions").upsert(data.questions.map((question, index) => ({
        id: questionIds[index]!,
        game_id: gameId,
        sort_order: index + 1,
        question_type: question.questionType,
        prompt: question.prompt,
        explanation: question.explanation,
        points: question.points,
        media_path: question.mediaPath ?? null,
        content: question.content,
      })));
      if (questionError) throw new Error("The game was saved, but its questions could not be updated.");
    }
    const keep = questionIds.filter(Boolean) as string[];
    let deletion = supabaseAdmin.from("game_questions").delete().eq("game_id", gameId);
    if (keep.length) deletion = deletion.not("id", "in", `(${keep.join(",")})`);
    await deletion;
    return { id: gameId, message: data.healthRelated ? "Saved. Health content must be reviewed again before publication." : "Game saved. Publish it when the content is ready." };
  });

export const reviewGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "review");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: game } = await supabaseAdmin.from("games").select("health_related").eq("id", data.id).maybeSingle();
    if (!game?.health_related) throw new Error("Only health-related content uses clinical review.");
    const { data: profile } = await ctx.supabase.from("profiles").select("full_name").eq("id", ctx.userId).maybeSingle();
    const reviewedAt = new Date();
    const nextReview = new Date(reviewedAt);
    nextReview.setFullYear(nextReview.getFullYear() + 1);
    const { error } = await supabaseAdmin.from("games").update({
      clinical_reviewer_id: ctx.userId,
      clinical_reviewer_name: profile?.full_name ?? "VITO clinical reviewer",
      reviewed_at: reviewedAt.toISOString(),
      next_review_at: nextReview.toISOString().slice(0, 10),
      status: "in_review",
    }).eq("id", data.id);
    if (error) throw new Error("Clinical approval could not be recorded.");
    return { ok: true };
  });

export const setGameStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: contentStatusSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: game } = await supabaseAdmin.from("games").select("health_related, clinical_reviewer_id, reviewed_at").eq("id", data.id).maybeSingle();
    if (!game) throw new Error("Game not found.");
    if (data.status === "published") {
      const { count } = await supabaseAdmin.from("game_questions").select("id", { count: "exact", head: true }).eq("game_id", data.id);
      if (!count) throw new Error("Add at least one question before publishing.");
      if (game.health_related && (!game.clinical_reviewer_id || !game.reviewed_at)) throw new Error("A Clinical Reviewer must approve this health content before publication.");
    }
    const { error } = await supabaseAdmin.from("games").update({ status: data.status, published_at: data.status === "published" ? new Date().toISOString() : null }).eq("id", data.id);
    if (error) throw new Error("The publication status could not be changed.");
    return { ok: true };
  });


export const duplicateGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: source, error: sourceError } = await supabaseAdmin.from("games").select("*").eq("id", data.id).maybeSingle();
    if (sourceError || !source) throw new Error("The game to duplicate could not be found.");
    const { data: sourceQuestions, error: questionsError } = await supabaseAdmin.from("game_questions").select("*").eq("game_id", data.id).order("sort_order");
    if (questionsError) throw new Error("The game questions could not be copied.");

    const gameId = crypto.randomUUID();
    const { error: insertError } = await supabaseAdmin.from("games").insert({
      id: gameId,
      slug: `${slugify(duplicateContentTitle(source.title))}-${gameId.slice(0, 8)}`,
      title: duplicateContentTitle(source.title),
      description: source.description,
      category: source.category,
      game_type: source.game_type,
      difficulty: source.difficulty,
      instructions: source.instructions,
      xp_reward: source.xp_reward,
      time_limit_seconds: source.time_limit_seconds,
      health_related: source.health_related,
      status: "draft",
      cover_path: source.cover_path,
      author_name: source.author_name,
      clinical_reviewer_id: null,
      clinical_reviewer_name: null,
      reviewed_at: null,
      next_review_at: null,
      published_at: null,
      version: source.version,
      references_text: source.references_text,
      created_by: ctx.userId,
    });
    if (insertError) throw new Error("The game could not be duplicated.");

    const questionRows = (sourceQuestions ?? []).map((question: { question_type: string; prompt: string; explanation: string; points: number; media_path: string | null; content: unknown }, index: number) => ({
      id: crypto.randomUUID(),
      game_id: gameId,
      sort_order: index + 1,
      question_type: question.question_type as GameQuestion["question_type"],
      prompt: question.prompt,
      explanation: question.explanation,
      points: question.points,
      media_path: question.media_path,
      content: question.content as GameQuestion["content"],
    }));
    if (questionRows.length) {
      const { error } = await supabaseAdmin.from("game_questions").insert(questionRows);
      if (error) {
        await supabaseAdmin.from("games").delete().eq("id", gameId);
        throw new Error("The game could not be duplicated completely. Please try again.");
      }
    }
    return { id: gameId };
  });

export const deleteGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [game, attempts, courseReferences] = await Promise.all([
      supabaseAdmin.from("games").select("status").eq("id", data.id).maybeSingle(),
      supabaseAdmin.from("game_attempts").select("id", { count: "exact", head: true }).eq("game_id", data.id),
      supabaseAdmin.from("courses").select("id", { count: "exact", head: true }).eq("final_game_id", data.id),
    ]);
    if (game.error || attempts.error || courseReferences.error) throw new Error("The game could not be checked for safe removal.");
    if (!game.data) throw new Error("Game not found.");
    const blocked = contentRemovalBlockReason({
      status: game.data.status as GameSummary["status"],
      learningRecords: attempts.count ?? 0,
      references: courseReferences.count ?? 0,
    });
    if (blocked) throw new Error(blocked);
    const { error } = await supabaseAdmin.from("games").delete().eq("id", data.id);
    if (error) throw new Error("The game could not be removed. Archive it instead if it has learning history.");
    return { ok: true };
  });

export const saveCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: CourseDraft) => courseInput.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const courseId = data.id ?? crypto.randomUUID();
    const { error } = await supabaseAdmin.from("courses").upsert({
      id: courseId,
      slug: `${slugify(data.title)}-${courseId.slice(0, 8)}`,
      title: data.title,
      summary: data.summary,
      description: data.description,
      category: data.category,
      difficulty: data.difficulty,
      pass_mark: data.passMark,
      xp_reward: data.xpReward,
      health_related: data.healthRelated,
      status: data.status,
      cover_path: data.coverPath ?? null,
      final_game_id: data.finalGameId ?? null,
      author_name: data.authorName ?? null,
      clinical_reviewer_id: null,
      clinical_reviewer_name: null,
      reviewed_at: null,
      next_review_at: null,
      published_at: null,
      version: data.version,
      references_text: data.referencesText ?? null,
      created_by: ctx.userId,
    });
    if (error) throw new Error("The course could not be saved.");

    const existingModules = await supabaseAdmin.from("course_modules").select("id").eq("course_id", courseId);
    for (const [index, row] of (existingModules.data ?? []).entries()) {
      await supabaseAdmin.from("course_modules").update({ sort_order: index + 1000 }).eq("id", row.id);
    }
    const moduleIds = data.modules.map((module) => module.id ?? crypto.randomUUID());
    const keepModules = moduleIds.filter(Boolean) as string[];
    let removeModules = supabaseAdmin.from("course_modules").delete().eq("course_id", courseId);
    if (keepModules.length) removeModules = removeModules.not("id", "in", `(${keepModules.join(",")})`);
    await removeModules;

    for (const [moduleIndex, module] of data.modules.entries()) {
      const moduleId = moduleIds[moduleIndex]!;
      const { error: moduleError } = await supabaseAdmin.from("course_modules").upsert({ id: moduleId, course_id: courseId, title: module.title, description: module.description, sort_order: moduleIndex + 1 });
      if (moduleError) throw new Error("A course module could not be saved.");
      const existingLessons = await supabaseAdmin.from("course_lessons").select("id").eq("module_id", moduleId);
      for (const [index, row] of (existingLessons.data ?? []).entries()) {
        await supabaseAdmin.from("course_lessons").update({ sort_order: index + 1000 }).eq("id", row.id);
      }
      const lessonIds = module.lessons.map((lesson) => lesson.id ?? crypto.randomUUID());
      if (module.lessons.length) {
        const { error: lessonError } = await supabaseAdmin.from("course_lessons").upsert(module.lessons.map((lesson, lessonIndex) => ({
          id: lessonIds[lessonIndex]!, module_id: moduleId, title: lesson.title, content: lesson.content,
          key_points: lesson.keyPoints, media_path: lesson.mediaPath ?? null, media_kind: lesson.mediaKind ?? null,
          resource_path: lesson.resourcePath ?? null, references_text: lesson.referencesText ?? null,
          duration_minutes: lesson.durationMinutes ?? null, sort_order: lessonIndex + 1,
        })));
        if (lessonError) throw new Error("A course lesson could not be saved.");
      }
      let removeLessons = supabaseAdmin.from("course_lessons").delete().eq("module_id", moduleId);
      if (lessonIds.length) removeLessons = removeLessons.not("id", "in", `(${lessonIds.join(",")})`);
      await removeLessons;
    }
    return { id: courseId, message: data.healthRelated ? "Course saved and returned to clinical review." : "Course saved." };
  });

export const reviewCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "review");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: course } = await supabaseAdmin.from("courses").select("health_related").eq("id", data.id).maybeSingle();
    if (!course?.health_related) throw new Error("Only health-related courses use clinical review.");
    const { data: profile } = await ctx.supabase.from("profiles").select("full_name").eq("id", ctx.userId).maybeSingle();
    const reviewedAt = new Date();
    const nextReview = new Date(reviewedAt);
    nextReview.setFullYear(nextReview.getFullYear() + 1);
    const { error } = await supabaseAdmin.from("courses").update({ clinical_reviewer_id: ctx.userId, clinical_reviewer_name: profile?.full_name ?? "VITO clinical reviewer", reviewed_at: reviewedAt.toISOString(), next_review_at: nextReview.toISOString().slice(0, 10), status: "in_review" }).eq("id", data.id);
    if (error) throw new Error("Course approval could not be recorded.");
    return { ok: true };
  });

export const setCourseStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: contentStatusSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: course } = await supabaseAdmin.from("courses").select("health_related, clinical_reviewer_id, reviewed_at, final_game_id").eq("id", data.id).maybeSingle();
    if (!course) throw new Error("Course not found.");
    if (data.status === "published") {
      if (course.health_related && (!course.clinical_reviewer_id || !course.reviewed_at)) throw new Error("A Clinical Reviewer must approve this course before publication.");
      if (!course.final_game_id) throw new Error("Choose a final assessment game before publishing.");
      const { data: modules } = await supabaseAdmin.from("course_modules").select("id").eq("course_id", data.id);
      const moduleIds = (modules ?? []).map((module: { id: string }) => module.id);
      if (!moduleIds.length) throw new Error("Add course modules and lessons before publishing.");
      const { count } = await supabaseAdmin.from("course_lessons").select("id", { count: "exact", head: true }).in("module_id", moduleIds);
      if (!count) throw new Error("Add at least one lesson before publishing.");
    }
    const { error } = await supabaseAdmin.from("courses").update({ status: data.status, published_at: data.status === "published" ? new Date().toISOString() : null }).eq("id", data.id);
    if (error) throw new Error("The course status could not be changed.");
    return { ok: true };
  });


export const duplicateCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: source, error: sourceError } = await supabaseAdmin.from("courses").select("*").eq("id", data.id).maybeSingle();
    if (sourceError || !source) throw new Error("The course to duplicate could not be found.");
    const { data: modules, error: modulesError } = await supabaseAdmin.from("course_modules").select("*").eq("course_id", data.id).order("sort_order");
    if (modulesError) throw new Error("The course modules could not be copied.");
    const sourceModules = (modules ?? []) as { id: string; title: string; description: string; sort_order: number }[];
    const sourceModuleIds = sourceModules.map((module) => module.id);
    const lessonsResult = sourceModuleIds.length
      ? await supabaseAdmin.from("course_lessons").select("*").in("module_id", sourceModuleIds).order("sort_order")
      : { data: [], error: null };
    if (lessonsResult.error) throw new Error("The course lessons could not be copied.");
    const sourceLessons = (lessonsResult.data ?? []) as {
      module_id: string;
      title: string;
      content: string;
      key_points: string[];
      media_path: string | null;
      media_kind: "image" | "video" | "document" | null;
      resource_path: string | null;
      references_text: string | null;
      duration_minutes: number | null;
      sort_order: number;
    }[];

    const courseId = crypto.randomUUID();
    const title = duplicateContentTitle(source.title, 180);
    const { error: insertError } = await supabaseAdmin.from("courses").insert({
      id: courseId,
      slug: `${slugify(title)}-${courseId.slice(0, 8)}`,
      title,
      summary: source.summary,
      description: source.description,
      category: source.category,
      difficulty: source.difficulty,
      pass_mark: source.pass_mark,
      xp_reward: source.xp_reward,
      health_related: source.health_related,
      status: "draft",
      cover_path: source.cover_path,
      final_game_id: source.final_game_id,
      author_name: source.author_name,
      clinical_reviewer_id: null,
      clinical_reviewer_name: null,
      reviewed_at: null,
      next_review_at: null,
      published_at: null,
      version: source.version,
      references_text: source.references_text,
      created_by: ctx.userId,
    });
    if (insertError) throw new Error("The course could not be duplicated.");

    const moduleIdMap = new Map<string, string>();
    const moduleRows = sourceModules.map((module, index) => {
      const id = crypto.randomUUID();
      moduleIdMap.set(module.id, id);
      return { id, course_id: courseId, title: module.title, description: module.description, sort_order: index + 1 };
    });
    if (moduleRows.length) {
      const { error } = await supabaseAdmin.from("course_modules").insert(moduleRows);
      if (error) {
        await supabaseAdmin.from("courses").delete().eq("id", courseId);
        throw new Error("The course could not be duplicated completely. Please try again.");
      }
    }
    const lessonRows = sourceLessons.map((lesson) => ({
      id: crypto.randomUUID(),
      module_id: moduleIdMap.get(lesson.module_id)!,
      title: lesson.title,
      content: lesson.content,
      key_points: lesson.key_points,
      media_path: lesson.media_path,
      media_kind: lesson.media_kind,
      resource_path: lesson.resource_path,
      references_text: lesson.references_text,
      duration_minutes: lesson.duration_minutes,
      sort_order: lesson.sort_order,
    }));
    if (lessonRows.length) {
      const { error } = await supabaseAdmin.from("course_lessons").insert(lessonRows);
      if (error) {
        await supabaseAdmin.from("courses").delete().eq("id", courseId);
        throw new Error("The course could not be duplicated completely. Please try again.");
      }
    }
    return { id: courseId };
  });

export const deleteCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [course, attempts, completions] = await Promise.all([
      supabaseAdmin.from("courses").select("status").eq("id", data.id).maybeSingle(),
      supabaseAdmin.from("game_attempts").select("id", { count: "exact", head: true }).eq("course_id", data.id),
      supabaseAdmin.from("course_completions").select("id", { count: "exact", head: true }).eq("course_id", data.id),
    ]);
    if (course.error || attempts.error || completions.error) throw new Error("The course could not be checked for safe removal.");
    if (!course.data) throw new Error("Course not found.");
    const blocked = contentRemovalBlockReason({
      status: course.data.status as GameSummary["status"],
      learningRecords: (attempts.count ?? 0) + (completions.count ?? 0),
    });
    if (blocked) throw new Error(blocked);
    const { error } = await supabaseAdmin.from("courses").delete().eq("id", data.id);
    if (error) throw new Error("The course could not be removed. Archive it instead if it has learning history.");
    return { ok: true };
  });

export const scheduleChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ gameId: z.string().uuid(), challengeDate: z.string().date(), xpBonus: z.number().int().min(0).max(1000) }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: game } = await supabaseAdmin.from("games").select("status").eq("id", data.gameId).maybeSingle();
    if (game?.status !== "published") throw new Error("Publish the game before scheduling its challenge.");
    const { error } = await supabaseAdmin.from("game_challenges").upsert({ game_id: data.gameId, challenge_date: data.challengeDate, xp_bonus: data.xpBonus, status: "published", created_by: ctx.userId }, { onConflict: "challenge_date" });
    if (error) throw new Error("The daily challenge could not be scheduled.");
    return { ok: true };
  });

export const setGameAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ identifier: z.string().trim().min(3).max(200), role: z.enum(["content_manager", "clinical_reviewer", "analyst"]), assign: z.boolean() }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const permissions = await gamesPermissions(ctx);
    if (!permissions.superAdmin) throw new Error("Only the Super Admin can change Games team permissions.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const identifier = data.identifier.toLowerCase();
    const { data: profile } = await supabaseAdmin.from("profiles").select("id").or(`email.ilike.${identifier},account_code.ilike.${identifier}`).maybeSingle();
    if (!profile) throw new Error("No registered account matches that email or VITO account ID.");
    const query = supabaseAdmin.from("game_admin_roles");
    const { error } = data.assign
      ? await query.upsert({ user_id: profile.id, role: data.role, created_by: ctx.userId })
      : await query.delete().eq("user_id", profile.id).eq("role", data.role);
    if (error) throw new Error("The Games team permission could not be changed.");
    return { ok: true };
  });

export const uploadGameMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: FormData) => {
    if (!(data instanceof FormData)) throw new Error("Choose a media file.");
    const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Choose a media file.");
    if (file.size <= 0 || file.size > 50 * 1024 * 1024) throw new Error("Media must be smaller than 50 MB.");
    if (!/^(image\/|video\/|application\/pdf$)/.test(file.type)) throw new Error("Use an image, video or PDF document.");
    return { file };
  })
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requirePermission(ctx, "content");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const extension = data.file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = `${ctx.userId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabaseAdmin.storage.from("games-media").upload(path, data.file, { contentType: data.file.type, upsert: false });
    if (error) throw new Error("The media file could not be uploaded.");
    const mediaKind = data.file.type.startsWith("image/") ? "image" : data.file.type.startsWith("video/") ? "video" : "document";
    return { path, mediaKind };
  });

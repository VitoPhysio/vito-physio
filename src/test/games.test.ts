import { describe, expect, it } from "vitest";
import { contentRemovalBlockReason, correctAnswerFor, deterministicShuffle, duplicateContentTitle, levelForXp, scoreAnswer, slugify, toPublicQuestion, xpForAttempt, type GameQuestion, type GameType } from "@/lib/games";

function question(question_type: GameType, content: GameQuestion["content"], answer?: unknown) {
  return {
    id: "question-1", game_id: "game-1", sort_order: 1, question_type,
    prompt: "Question", explanation: "Learning note", points: 20, content, media_path: null,
  } satisfies GameQuestion;
}

describe("database-driven game scoring", () => {
  it("scores single choice, scenario and true/false answers case-insensitively", () => {
    for (const type of ["multiple_choice", "scenario", "true_false", "image_identification"] as const) {
      expect(scoreAnswer(question(type, { correct: "True" }), " true ").earned).toBe(20);
      expect(scoreAnswer(question(type, { correct: "True" }), "False").earned).toBe(0);
    }
  });

  it("requires the complete set for multiple select", () => {
    const q = question("multiple_select", { correct: ["A", "B"] });
    expect(scoreAnswer(q, ["b", "a"]).correct).toBe(true);
    expect(scoreAnswer(q, ["A"]).correct).toBe(false);
    expect(scoreAnswer(q, ["A", "B", "C"]).correct).toBe(false);
  });

  it("gives matching partial credit but requires every pair for full credit", () => {
    const q = question("matching", { pairs: [{ left: "A", right: "One" }, { left: "B", right: "Two" }] });
    expect(scoreAnswer(q, { A: "One", B: "wrong" })).toMatchObject({ earned: 10, correct: false });
    expect(scoreAnswer(q, { A: "One", B: "Two" })).toMatchObject({ earned: 20, correct: true });
  });

  it("checks ordering, accepted fill-blank answers and flashcard reveal", () => {
    expect(scoreAnswer(question("ordering", { options: ["Warm up", "Play", "Recover"] }), ["Play", "Warm up", "Recover"]).earned).toBe(0);
    expect(scoreAnswer(question("ordering", { options: ["Warm up", "Play", "Recover"] }), ["Warm up", "Play", "Recover"]).earned).toBe(20);
    expect(scoreAnswer(question("fill_blank", { correct: "Anterior cruciate ligament", accepted: ["ACL"] }), "acl").earned).toBe(20);
    expect(scoreAnswer(question("flashcard", {}), true).earned).toBe(20);
  });

  it("strips answer keys and explanations from public questions", () => {
    const q = question("multiple_choice", { options: ["A", "B"], correct: "A" });
    const result = toPublicQuestion(q);
    expect(result.content).toEqual({ options: ["A", "B"] });
    expect(JSON.stringify(result)).not.toContain('"correct"');
    expect(JSON.stringify(result)).not.toContain("Learning note");
    expect(correctAnswerFor(q)).toBe("A");
  });

  it("shuffles ordering options without changing their membership", () => {
    const values = ["One", "Two", "Three", "Four"];
    expect(deterministicShuffle(values, "seed")).toEqual(deterministicShuffle(values, "seed"));
    expect(deterministicShuffle(values, "seed").sort()).toEqual([...values].sort());
  });

  it("awards proportional XP only on the first rewarded completion", () => {
    expect(xpForAttempt(40, 75, false)).toBe(30);
    expect(xpForAttempt(40, 100, true)).toBe(0);
    expect(xpForAttempt(40, 150, false)).toBe(40);
  });


  it("creates bounded copy names without carrying a long title over the database limit", () => {
    expect(duplicateContentTitle("Sports Trivia")).toBe("Sports Trivia (Copy)");
    expect(duplicateContentTitle("A".repeat(160))).toHaveLength(160);
  });

  it("protects learning history and course references from permanent removal", () => {
    expect(contentRemovalBlockReason({ status: "archived", learningRecords: 1 })).toContain("Archive");
    expect(contentRemovalBlockReason({ status: "draft", learningRecords: 0, references: 1 })).toContain("course assessment");
    expect(contentRemovalBlockReason({ status: "published", learningRecords: 0 })).toContain("Archive");
    expect(contentRemovalBlockReason({ status: "draft", learningRecords: 0 })).toBeNull();
  });

  it("uses 300 XP levels and creates safe slugs", () => {
    expect(levelForXp(450)).toMatchObject({ level: 2, title: "Sports Explorer", nextLevelXp: 150 });
    expect(levelForXp(0)).toMatchObject({ level: 1, nextLevelXp: 300 });
    expect(slugify(" Injury Prevention & Sports Safety! ")).toBe("injury-prevention-sports-safety");
  });
});

import { describe, expect, it } from "vitest";
import { COMMENT_REACTIONS, orderCommentThreads, type ThreadComment } from "../lib/comment-threads";
const comment = (id: string, parent: string | null = null): ThreadComment => ({ id, parent_comment_id: parent, author_id: "author", author_name: "Athlete", author_avatar_path: null, body: id, created_at: "2026-12-29T17:00:00Z", reactions: {}, my_reaction: null });
describe("specific comment conversations", () => {
  it("keeps a reply under the exact comment instead of another comment", () => {
    expect(orderCommentThreads([comment("one"), comment("two"), comment("reply", "one")]).map(({ comment: c, depth }) => [c.id, depth])).toEqual([["one", 0], ["reply", 1], ["two", 0]]);
  });
  it("preserves replies to replies", () => {
    expect(orderCommentThreads([comment("c", "b"), comment("a"), comment("b", "a")]).map(({ comment: c, depth }) => [c.id, depth])).toEqual([["a", 0], ["b", 1], ["c", 2]]);
  });
  it("keeps comments whose parent was deleted or is on another page", () => {
    expect(orderCommentThreads([comment("reply", "missing")])).toEqual([{ comment: comment("reply", "missing"), depth: 0 }]);
  });
  it("does not duplicate comments when pages overlap", () => {
    expect(orderCommentThreads([comment("one"), comment("one")])).toHaveLength(1);
  });
  it("handles corrupt cycles without looping or hiding comments", () => {
    expect(orderCommentThreads([comment("a", "b"), comment("b", "a")])).toHaveLength(2);
  });
  it("offers the supported comment reactions", () => {
    expect(COMMENT_REACTIONS).toEqual(["👍", "❤️", "🎉", "💪"]);
  });
});

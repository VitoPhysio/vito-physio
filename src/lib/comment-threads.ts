export const COMMENT_REACTIONS = ["👍", "❤️", "🎉", "💪"] as const;

export type ThreadComment = {
  id: string;
  author_id: string;
  author_name: string | null;
  author_avatar_path: string | null;
  body: string;
  created_at: string;
  parent_comment_id: string | null;
  reactions: Record<string, number>;
  my_reaction: string | null;
};

/** Parents before children, including older pages and deleted/missing parents. */
export function orderCommentThreads(comments: ThreadComment[]) {
  const unique = [...new Map(comments.map((item) => [item.id, item])).values()];
  const ids = new Set(unique.map((item) => item.id));
  const children = new Map<string, ThreadComment[]>();
  for (const item of unique) {
    if (item.parent_comment_id && ids.has(item.parent_comment_id)) {
      const siblings = children.get(item.parent_comment_id) ?? [];
      siblings.push(item);
      children.set(item.parent_comment_id, siblings);
    }
  }
  const result: { comment: ThreadComment; depth: number }[] = [];
  const visited = new Set<string>();
  function visit(item: ThreadComment, depth: number) {
    if (visited.has(item.id)) return;
    visited.add(item.id);
    result.push({ comment: item, depth: Math.min(depth, 3) });
    for (const child of children.get(item.id) ?? []) visit(child, depth + 1);
  }
  for (const item of unique) {
    if (!item.parent_comment_id || !ids.has(item.parent_comment_id)) visit(item, 0);
  }
  for (const item of unique) visit(item, 0);
  return result;
}

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PhotoAvatar } from "@/components/vito/Photo";
import { supabase } from "@/integrations/supabase/client";
import { COMMENT_REACTIONS, orderCommentThreads, type ThreadComment } from "@/lib/comment-threads";

export function PostComments({ postId }: { postId: string }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<ThreadComment | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const comments = useInfiniteQuery({
    queryKey: ["social-comments", postId],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("list_social_comment_threads", {
        _post_id: postId, _offset: pageParam, _limit: 100,
      });
      if (error) throw error;
      return (data ?? []) as ThreadComment[];
    },
    getNextPageParam: (last, pages) => last.length === 100 ? pages.length * 100 : undefined,
  });
  const rows = comments.data?.pages.flat() ?? [];
  const send = useMutation({
    mutationFn: async () => {
      const { error } = replyTo
        ? await supabase.rpc("reply_social_comment", { _post_id: postId, _parent_comment_id: replyTo.id, _body: body.trim() })
        : await supabase.rpc("add_social_comment", { _post_id: postId, _body: body.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      setBody(""); setReplyTo(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["social-comments", postId] }),
        queryClient.invalidateQueries({ queryKey: ["social-posts"] }),
      ]);
      toast.success("Comment sent");
    },
    onError: () => toast.error("Your comment could not be sent. Your text is still here; please try again."),
  });
  const react = useMutation({
    mutationFn: async ({ id, emoji }: { id: string; emoji: string }) => {
      const { error } = await supabase.rpc("toggle_social_comment_reaction", { _comment_id: id, _emoji: emoji });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["social-comments", postId] }),
    onError: () => toast.error("Reaction could not be saved. Please try again."),
  });

  return <section aria-label="Post comments" className="space-y-4 rounded-xl bg-secondary/40 p-3 sm:p-4">
    <h3 className="text-sm font-semibold">Comments</h3>
    {comments.isPending && <p role="status" className="text-sm text-muted-foreground">Loading comments…</p>}
    {comments.isError && <div role="alert" className="text-sm text-destructive">Comments could not be loaded. <Button variant="outline" size="sm" onClick={() => void comments.refetch()}>Retry comments</Button></div>}
    {!comments.isPending && !comments.isError && !rows.length && <p className="text-sm text-muted-foreground">Be the first to comment.</p>}
    {orderCommentThreads(rows).map(({ comment: item, depth }) => {
      const parent = rows.find((row) => row.id === item.parent_comment_id);
      return <article key={item.id} aria-label={`Comment by ${item.author_name || "VITO Physio member"}`} style={{ marginInlineStart: `${depth * 12}px` }} className={depth ? "border-l-2 border-primary/20 pl-2" : ""}>
        <div className="flex items-start gap-2">
          <Link to="/members/$memberId" params={{ memberId: item.author_id }} aria-label={`Open ${item.author_name || "member"}'s profile`} className="shrink-0 rounded-full">
            <PhotoAvatar path={item.author_avatar_path} name={item.author_name} className="size-8" />
          </Link>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="rounded-xl bg-background px-3 py-2">
              <Link to="/members/$memberId" params={{ memberId: item.author_id }} className="text-xs font-bold hover:underline">{item.author_name || "VITO Physio member"}</Link>
              {item.parent_comment_id && <p className="mt-1 truncate text-xs text-muted-foreground">Replying to {parent?.author_name || "an earlier comment"}{parent ? `: ${parent.body}` : ""}</p>}
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{item.body}</p>
              <time dateTime={item.created_at} className="mt-1 block text-[11px] text-muted-foreground">{new Date(item.created_at).toLocaleString()}</time>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <Button variant="ghost" size="sm" disabled={send.isPending} onClick={() => { setReplyTo(item); inputRef.current?.focus(); }} className="h-9 px-2 text-xs">Reply</Button>
              {COMMENT_REACTIONS.map((emoji) => <button key={emoji} type="button" aria-label={`React ${emoji}`} aria-pressed={item.my_reaction === emoji} disabled={react.isPending} onClick={() => react.mutate({ id: item.id, emoji })} className={`min-h-9 min-w-9 rounded-full border px-2 text-sm focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 ${item.my_reaction === emoji ? "border-primary bg-primary/10 text-primary" : "border-transparent hover:bg-secondary"}`}>
                {emoji} {item.reactions[emoji] ? <span className="text-xs">{item.reactions[emoji]}</span> : null}
              </button>)}
            </div>
          </div>
        </div>
      </article>;
    })}
    {comments.hasNextPage && <Button variant="outline" size="sm" disabled={comments.isFetchingNextPage} onClick={() => void comments.fetchNextPage()}>{comments.isFetchingNextPage ? "Loading…" : "Load more comments"}</Button>}
    <form onSubmit={(event) => { event.preventDefault(); if (body.trim() && !send.isPending) send.mutate(); }} className="sticky bottom-0 space-y-2 rounded-xl border bg-card p-3">
      {replyTo && <div role="status" className="flex items-center justify-between gap-2 text-xs text-primary"><span className="min-w-0 truncate">Replying to {replyTo.author_name || "VITO Physio member"}: {replyTo.body}</span><Button type="button" variant="ghost" size="icon" aria-label="Cancel reply" disabled={send.isPending} onClick={() => setReplyTo(null)} className="size-8 shrink-0"><X className="size-4" /></Button></div>}
      <div className="flex items-end gap-2">
        <Textarea ref={inputRef} value={body} disabled={send.isPending} onChange={(event) => setBody(event.target.value)} rows={2} maxLength={800} placeholder={replyTo ? "Write a reply…" : "Write a comment…"} aria-label={replyTo ? "Write a reply" : "Write a comment"} />
        <Button type="submit" size="icon" disabled={!body.trim() || send.isPending} aria-label={replyTo ? "Send reply" : "Send comment"} className="shrink-0"><Send className="size-4" /></Button>
      </div>
    </form>
  </section>;
}

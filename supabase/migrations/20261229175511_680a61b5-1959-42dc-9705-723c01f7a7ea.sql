ALTER FUNCTION public.reply_social_comment(uuid,uuid,text) SECURITY INVOKER;
ALTER FUNCTION public.toggle_social_comment_reaction(uuid,text) SECURITY INVOKER;
GRANT SELECT,INSERT ON public.social_comments TO authenticated;
CREATE INDEX social_comments_parent_post_idx ON public.social_comments(parent_comment_id,post_id);
ALTER POLICY comment_reactions_read ON public.social_comment_reactions USING (EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile((SELECT auth.uid()),sp.author_id)));
ALTER POLICY comment_reactions_insert ON public.social_comment_reactions WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile((SELECT auth.uid()),sp.author_id)));
ALTER POLICY comment_reactions_update ON public.social_comment_reactions USING (user_id=(SELECT auth.uid())) WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile((SELECT auth.uid()),sp.author_id)));
ALTER POLICY comment_reactions_delete ON public.social_comment_reactions USING (user_id=(SELECT auth.uid()));
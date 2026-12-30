ALTER TABLE public.social_comments ADD COLUMN parent_comment_id uuid;
ALTER TABLE public.social_comments ADD CONSTRAINT social_comments_id_post_unique UNIQUE (id, post_id), ADD CONSTRAINT social_comments_parent_same_post FOREIGN KEY (parent_comment_id, post_id) REFERENCES public.social_comments(id, post_id) ON DELETE SET NULL (parent_comment_id), ADD CONSTRAINT social_comments_not_self_reply CHECK (parent_comment_id IS DISTINCT FROM id);
CREATE INDEX social_comments_parent_idx ON public.social_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS social_comments_post_created_idx ON public.social_comments(post_id, created_at, id);
CREATE TABLE public.social_comment_reactions (
 comment_id uuid NOT NULL REFERENCES public.social_comments(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 emoji text NOT NULL CHECK (emoji IN ('👍','❤️','🎉','💪')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (comment_id,user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_comment_reactions TO authenticated;
GRANT ALL ON public.social_comment_reactions TO service_role;
ALTER TABLE public.social_comment_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY comment_reactions_read ON public.social_comment_reactions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile(auth.uid(),sp.author_id)));
CREATE POLICY comment_reactions_insert ON public.social_comment_reactions FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile(auth.uid(),sp.author_id)));
CREATE POLICY comment_reactions_update ON public.social_comment_reactions FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid() AND EXISTS (SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=comment_id AND public.social_can_view_profile(auth.uid(),sp.author_id)));
CREATE POLICY comment_reactions_delete ON public.social_comment_reactions FOR DELETE TO authenticated USING (user_id=auth.uid());
CREATE INDEX social_comment_reactions_user_idx ON public.social_comment_reactions(user_id);
CREATE FUNCTION public.touch_comment_reaction() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER touch_comment_reaction BEFORE UPDATE ON public.social_comment_reactions FOR EACH ROW EXECUTE FUNCTION public.touch_comment_reaction();
CREATE FUNCTION public.reply_social_comment(_post_id uuid, _parent_comment_id uuid, _body text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.social_posts sp WHERE sp.id=_post_id AND public.social_can_view_profile(auth.uid(),sp.author_id)) THEN RAISE EXCEPTION 'That post is not available'; END IF;
 IF length(trim(coalesce(_body,''))) NOT BETWEEN 1 AND 800 THEN RAISE EXCEPTION 'Comments must be between 1 and 800 characters'; END IF;
 IF _parent_comment_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.social_comments WHERE id=_parent_comment_id AND post_id=_post_id) THEN RAISE EXCEPTION 'That comment is not available on this post'; END IF;
 INSERT INTO public.social_comments(post_id,author_id,body,parent_comment_id) VALUES(_post_id,auth.uid(),trim(_body),_parent_comment_id) RETURNING id INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.toggle_social_comment_reaction(_comment_id uuid, _emoji text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.social_comments sc JOIN public.social_posts sp ON sp.id=sc.post_id WHERE sc.id=_comment_id AND public.social_can_view_profile(auth.uid(),sp.author_id)) THEN RAISE EXCEPTION 'That comment is not available'; END IF;
 IF _emoji IS NULL OR _emoji NOT IN ('👍','❤️','🎉','💪') THEN RAISE EXCEPTION 'Choose a supported reaction'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_comment_id::text || auth.uid()::text,0));
 DELETE FROM public.social_comment_reactions WHERE comment_id=_comment_id AND user_id=auth.uid() AND emoji=_emoji;
 IF NOT FOUND THEN INSERT INTO public.social_comment_reactions(comment_id,user_id,emoji) VALUES(_comment_id,auth.uid(),_emoji) ON CONFLICT(comment_id,user_id) DO UPDATE SET emoji=EXCLUDED.emoji,updated_at=now(); END IF;
END $$;
CREATE FUNCTION public.list_social_comment_threads(_post_id uuid, _offset integer DEFAULT 0, _limit integer DEFAULT 100) RETURNS TABLE(id uuid,author_id uuid,author_name text,author_avatar_path text,body text,created_at timestamptz,parent_comment_id uuid,reactions jsonb,my_reaction text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT sc.id,sc.author_id,p.full_name,p.avatar_path,sc.body,sc.created_at,sc.parent_comment_id,
 coalesce((SELECT jsonb_object_agg(r.emoji,r.total) FROM (SELECT emoji,count(*) AS total FROM public.social_comment_reactions WHERE comment_id=sc.id GROUP BY emoji) r),'{}'::jsonb),
 (SELECT emoji FROM public.social_comment_reactions WHERE comment_id=sc.id AND user_id=auth.uid())
 FROM public.social_comments sc JOIN public.profiles p ON p.id=sc.author_id JOIN public.social_posts sp ON sp.id=sc.post_id
 WHERE auth.uid() IS NOT NULL AND sc.post_id=_post_id AND public.social_can_view_profile(auth.uid(),sp.author_id)
 ORDER BY sc.created_at,sc.id LIMIT greatest(1,least(coalesce(_limit,100),100)) OFFSET greatest(0,coalesce(_offset,0))
$$;
REVOKE ALL ON FUNCTION public.reply_social_comment(uuid,uuid,text),public.toggle_social_comment_reaction(uuid,text),public.list_social_comment_threads(uuid,integer,integer),public.touch_comment_reaction() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reply_social_comment(uuid,uuid,text),public.toggle_social_comment_reaction(uuid,text),public.list_social_comment_threads(uuid,integer,integer) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.notify_social_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE post_author uuid; parent_author uuid;
BEGIN
 SELECT author_id INTO post_author FROM public.social_posts WHERE id=new.post_id;
 PERFORM public.create_notification(post_author,'comments','New comment','Someone commented on your post.','social_comment',new.id,new.author_id,'/members/' || post_author::text || '#post-' || new.post_id::text);
 IF new.parent_comment_id IS NOT NULL THEN
 SELECT author_id INTO parent_author FROM public.social_comments WHERE id=new.parent_comment_id;
 IF parent_author IS DISTINCT FROM post_author THEN
 PERFORM public.create_notification(parent_author,'comments','New reply','Someone replied to your comment.','social_comment_reply',new.id,new.author_id,'/members/' || post_author::text || '#post-' || new.post_id::text);
 END IF;
 END IF;
 RETURN new;
END $$;
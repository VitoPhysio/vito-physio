CREATE TABLE public.game_admin_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('content_manager', 'clinical_reviewer', 'analyst')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
GRANT SELECT ON public.game_admin_roles TO authenticated;
GRANT ALL ON public.game_admin_roles TO service_role;

CREATE OR REPLACE FUNCTION public.games_can_content(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'super_admin') OR public.has_role(_user_id, 'vito_admin') OR EXISTS (
    SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id AND role = 'content_manager'
  );
$$;
CREATE OR REPLACE FUNCTION public.games_can_review(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id AND role = 'clinical_reviewer');
$$;
CREATE OR REPLACE FUNCTION public.games_can_analyse(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'super_admin') OR public.has_role(_user_id, 'vito_admin') OR EXISTS (
    SELECT 1 FROM public.game_admin_roles WHERE user_id = _user_id
  );
$$;
CREATE OR REPLACE FUNCTION public.games_can_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.games_can_analyse(_user_id);
$$;
REVOKE EXECUTE ON FUNCTION public.games_can_content(uuid), public.games_can_review(uuid), public.games_can_analyse(uuid), public.games_can_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.games_can_content(uuid), public.games_can_review(uuid), public.games_can_analyse(uuid), public.games_can_admin(uuid) TO authenticated, service_role;

ALTER TABLE public.game_admin_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can see their Games permissions and super admins can manage the team" ON public.game_admin_roles
FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'super_admin'));

CREATE TABLE public.games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  game_type text NOT NULL,
  difficulty text NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  instructions text NOT NULL,
  xp_reward integer NOT NULL DEFAULT 20 CHECK (xp_reward >= 0 AND xp_reward <= 1000),
  time_limit_seconds integer CHECK (time_limit_seconds IS NULL OR time_limit_seconds BETWEEN 10 AND 7200),
  health_related boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  cover_path text,
  author_name text,
  clinical_reviewer_id uuid REFERENCES public.profiles(id),
  clinical_reviewer_name text,
  reviewed_at timestamptz,
  next_review_at date,
  published_at timestamptz,
  version text NOT NULL DEFAULT '0.1',
  references_text text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX games_status_idx ON public.games(status);
CREATE INDEX games_reviewer_idx ON public.games(clinical_reviewer_id);
GRANT SELECT ON public.games TO authenticated;
GRANT ALL ON public.games TO service_role;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read available Games and the Games team can read all" ON public.games
FOR SELECT TO authenticated USING (status IN ('published', 'in_review') OR public.games_can_admin(auth.uid()));

CREATE TABLE public.game_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  question_type text NOT NULL CHECK (question_type IN ('multiple_choice', 'multiple_select', 'true_false', 'image_identification', 'matching', 'ordering', 'scenario', 'fill_blank', 'flashcard')),
  prompt text NOT NULL,
  explanation text NOT NULL DEFAULT '',
  points integer NOT NULL DEFAULT 10 CHECK (points BETWEEN 0 AND 100),
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  media_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (game_id, sort_order)
);
CREATE INDEX game_questions_game_idx ON public.game_questions(game_id, sort_order);
GRANT SELECT ON public.game_questions TO authenticated;
GRANT ALL ON public.game_questions TO service_role;
ALTER TABLE public.game_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only Games content editors and reviewers can read answer keys" ON public.game_questions
FOR SELECT TO authenticated USING (public.games_can_content(auth.uid()) OR public.games_can_review(auth.uid()));

CREATE TABLE public.game_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  challenge_date date NOT NULL UNIQUE,
  xp_bonus integer NOT NULL DEFAULT 20 CHECK (xp_bonus BETWEEN 0 AND 1000),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_challenges_game_idx ON public.game_challenges(game_id);
CREATE INDEX game_challenges_date_idx ON public.game_challenges(challenge_date, status);
GRANT SELECT ON public.game_challenges TO authenticated;
GRANT ALL ON public.game_challenges TO service_role;
ALTER TABLE public.game_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read scheduled challenges" ON public.game_challenges
FOR SELECT TO authenticated USING (status = 'published' OR public.games_can_admin(auth.uid()));

CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  difficulty text NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  pass_mark integer NOT NULL DEFAULT 80 CHECK (pass_mark BETWEEN 0 AND 100),
  xp_reward integer NOT NULL DEFAULT 100 CHECK (xp_reward BETWEEN 0 AND 2000),
  health_related boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  cover_path text,
  final_game_id uuid REFERENCES public.games(id),
  author_name text,
  clinical_reviewer_id uuid REFERENCES public.profiles(id),
  clinical_reviewer_name text,
  reviewed_at timestamptz,
  next_review_at date,
  published_at timestamptz,
  version text NOT NULL DEFAULT '0.1',
  references_text text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX courses_status_idx ON public.courses(status);
CREATE INDEX courses_final_game_idx ON public.courses(final_game_id);
CREATE INDEX courses_reviewer_idx ON public.courses(clinical_reviewer_id);
GRANT SELECT ON public.courses TO authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read course outlines and the Games team can read all" ON public.courses
FOR SELECT TO authenticated USING (status IN ('published', 'in_review') OR public.games_can_admin(auth.uid()));

CREATE TABLE public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, sort_order)
);
CREATE INDEX course_modules_course_idx ON public.course_modules(course_id, sort_order);
GRANT SELECT ON public.course_modules TO authenticated;
GRANT ALL ON public.course_modules TO service_role;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read available course module outlines" ON public.course_modules
FOR SELECT TO authenticated USING (public.games_can_admin(auth.uid()) OR EXISTS (
  SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status IN ('published', 'in_review')
));

CREATE TABLE public.course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  key_points text[] NOT NULL DEFAULT '{}',
  media_path text,
  media_kind text CHECK (media_kind IS NULL OR media_kind IN ('image', 'video', 'document')),
  resource_path text,
  references_text text,
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_id, sort_order)
);
CREATE INDEX course_lessons_module_idx ON public.course_lessons(module_id, sort_order);
GRANT SELECT ON public.course_lessons TO authenticated;
GRANT ALL ON public.course_lessons TO service_role;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lessons become readable only when their course is published" ON public.course_lessons
FOR SELECT TO authenticated USING (public.games_can_admin(auth.uid()) OR EXISTS (
  SELECT 1 FROM public.course_modules m JOIN public.courses c ON c.id = m.course_id
  WHERE m.id = module_id AND c.status = 'published'
));

CREATE TABLE public.game_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  challenge_id uuid REFERENCES public.game_challenges(id),
  course_id uuid REFERENCES public.courses(id),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score integer NOT NULL,
  max_score integer NOT NULL,
  percentage numeric NOT NULL,
  base_xp integer NOT NULL DEFAULT 0,
  bonus_xp integer NOT NULL DEFAULT 0,
  xp_earned integer NOT NULL DEFAULT 0,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_attempts_user_idx ON public.game_attempts(user_id, completed_at DESC);
CREATE INDEX game_attempts_game_idx ON public.game_attempts(game_id, completed_at DESC);
CREATE INDEX game_attempts_challenge_idx ON public.game_attempts(challenge_id);
CREATE INDEX game_attempts_course_idx ON public.game_attempts(course_id);
CREATE UNIQUE INDEX game_attempts_one_base_reward ON public.game_attempts(user_id, game_id) WHERE base_xp > 0;
CREATE UNIQUE INDEX game_attempts_one_challenge_reward ON public.game_attempts(user_id, challenge_id) WHERE bonus_xp > 0;
GRANT SELECT ON public.game_attempts TO authenticated;
GRANT ALL ON public.game_attempts TO service_role;
ALTER TABLE public.game_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read only their own game attempts" ON public.game_attempts
FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.course_lesson_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX course_lesson_progress_lesson_idx ON public.course_lesson_progress(lesson_id);
GRANT SELECT ON public.course_lesson_progress TO authenticated;
GRANT ALL ON public.course_lesson_progress TO service_role;
ALTER TABLE public.course_lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read only their own lesson progress" ON public.course_lesson_progress
FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.course_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  attempt_id uuid REFERENCES public.game_attempts(id),
  badge_name text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);
CREATE INDEX course_completions_course_idx ON public.course_completions(course_id);
CREATE INDEX course_completions_attempt_idx ON public.course_completions(attempt_id);
GRANT SELECT ON public.course_completions TO authenticated;
GRANT ALL ON public.course_completions TO service_role;
ALTER TABLE public.course_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read only their own course badges" ON public.course_completions
FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.games_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER touch_game_admin_roles BEFORE UPDATE ON public.game_admin_roles FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_games BEFORE UPDATE ON public.games FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_game_questions BEFORE UPDATE ON public.game_questions FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_game_challenges BEFORE UPDATE ON public.game_challenges FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_courses BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_course_modules BEFORE UPDATE ON public.course_modules FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_course_lessons BEFORE UPDATE ON public.course_lessons FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_game_attempts BEFORE UPDATE ON public.game_attempts FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_course_lesson_progress BEFORE UPDATE ON public.course_lesson_progress FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();
CREATE TRIGGER touch_course_completions BEFORE UPDATE ON public.course_completions FOR EACH ROW EXECUTE FUNCTION public.games_touch_updated_at();

CREATE POLICY "Games administrators can manage private Games media" ON storage.objects
FOR ALL TO authenticated USING (bucket_id = 'games-media' AND public.games_can_admin(auth.uid()))
WITH CHECK (bucket_id = 'games-media' AND public.games_can_content(auth.uid()));

INSERT INTO public.games (id, slug, title, description, category, game_type, difficulty, instructions, xp_reward, health_related, status, author_name, published_at, version, references_text) VALUES
('a0000000-0000-4000-8000-000000000001', 'sports-trivia', 'Sports Trivia', 'Test your knowledge of sports, rules and famous formats.', 'Sports knowledge', 'multiple_choice', 'beginner', 'Choose one answer for each question, check the explanation, then submit your score.', 40, false, 'published', 'VITO Physio content team', now(), '1.0', 'Official sporting rules and competition formats.'),
('a0000000-0000-4000-8000-000000000002', 'injury-detective', 'Injury Detective', 'Explore fictional injury scenarios and practise safe decision-making.', 'Injury education', 'scenario', 'beginner', 'Read each fictional scenario and choose the safest response. This does not diagnose an injury.', 60, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for clinical review using sports-medicine guidance.'),
('a0000000-0000-4000-8000-000000000003', 'body-explorer', 'Body Explorer', 'Identify anatomical structures and build body awareness for sport.', 'Anatomy', 'image_identification', 'beginner', 'Identify the structure shown or described, then read the learning note.', 60, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for clinical and anatomical review.'),
('a0000000-0000-4000-8000-000000000004', 'rehab-challenge', 'Rehab Challenge', 'Learn rehabilitation concepts through sequencing and matching activities.', 'Rehabilitation', 'ordering', 'intermediate', 'Arrange the learning stages or match the concepts. This is not an individual rehabilitation prescription.', 60, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for clinical review using rehabilitation literature.'),
('a0000000-0000-4000-8000-000000000005', 'myth-or-fact', 'Myth or Fact', 'Challenge common sports-health claims and learn the explanation.', 'Sports health', 'true_false', 'beginner', 'Decide whether each statement is a myth or a fact, then read why.', 40, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for clinical review.'),
('a0000000-0000-4000-8000-000000000006', 'match-the-pairs', 'Match the Pairs', 'Connect sporting terms with their definitions.', 'Sports knowledge', 'matching', 'beginner', 'Choose the definition that matches each sporting term.', 30, false, 'in_review', 'VITO Physio content team', null, '0.1', 'Official sporting terminology.'),
('a0000000-0000-4000-8000-000000000007', 'sports-safety', 'Sports Safety', 'Choose appropriate responses to fictional sporting safety situations.', 'Injury prevention', 'scenario', 'beginner', 'Choose the safest response in each fictional situation. Emergency warnings require real professional help.', 50, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for clinical review using CDC and sports-safety guidance.'),
('a0000000-0000-4000-8000-000000000008', 'picture-challenge', 'Picture Challenge', 'Identify body parts, sporting equipment and visual learning cues.', 'Visual learning', 'image_identification', 'beginner', 'Study the image and select what it shows.', 40, true, 'in_review', 'VITO Physio content team', null, '0.1', 'Proposed for content and clinical review.'),
('a0000000-0000-4000-8000-000000000009', 'daily-sports-challenge', 'Daily Sports Challenge', 'Five quick questions about sports formats and terminology.', 'Daily challenge', 'multiple_choice', 'beginner', 'Answer five questions. Your first completion earns base XP and today’s challenge bonus.', 20, false, 'published', 'VITO Physio content team', now(), '1.0', 'Official sporting rules and competition formats.');

INSERT INTO public.game_questions (id, game_id, sort_order, question_type, prompt, explanation, points, content) VALUES
('aa000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 1, 'multiple_choice', 'How many players from one football team are on the pitch at the start of play?', 'Association football teams begin with eleven players, including the goalkeeper.', 10, '{"options":["9","10","11","12"],"correct":"11"}'),
('aa000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 2, 'multiple_choice', 'What is the standard marathon distance?', 'A standard marathon is 42.195 kilometres, or 26 miles and 385 yards.', 10, '{"options":["21.098 km","42.195 km","50 km","10 km"],"correct":"42.195 km"}'),
('aa000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 3, 'multiple_choice', 'Which sport uses a shuttlecock?', 'Badminton is played with a shuttlecock and rackets.', 10, '{"options":["Squash","Badminton","Table tennis","Tennis"],"correct":"Badminton"}'),
('aa000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 4, 'multiple_choice', 'How many points is a basketball free throw worth?', 'A successful basketball free throw is worth one point.', 10, '{"options":["1","2","3","4"],"correct":"1"}'),
('aa000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 5, 'multiple_choice', 'In which sport is a try a method of scoring?', 'A try is a method of scoring in rugby.', 10, '{"options":["Hockey","Rugby","Cricket","Netball"],"correct":"Rugby"}'),
('aa000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000009', 1, 'multiple_choice', 'Which colour card usually means that a football player is sent off?', 'A red card indicates a sending-off in association football.', 10, '{"options":["Blue","Green","Yellow","Red"],"correct":"Red"}'),
('aa000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000009', 2, 'multiple_choice', 'In tennis, what follows deuce when one player leads by one point?', 'The player leading by one point after deuce has the advantage.', 10, '{"options":["Break point","Advantage","Let","Love"],"correct":"Advantage"}'),
('aa000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000009', 3, 'multiple_choice', 'Which athletics event combines ten disciplines?', 'The decathlon combines ten track and field disciplines.', 10, '{"options":["Heptathlon","Triathlon","Decathlon","Pentathlon"],"correct":"Decathlon"}'),
('aa000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000009', 4, 'multiple_choice', 'How many points is a successful basketball shot from beyond the three-point line worth?', 'A successful shot from beyond the three-point line is worth three points.', 10, '{"options":["1","2","3","4"],"correct":"3"}'),
('aa000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000009', 5, 'multiple_choice', 'Which sport uses a puck?', 'Ice hockey is played with a puck.', 10, '{"options":["Ice hockey","Volleyball","Baseball","Golf"],"correct":"Ice hockey"}');

INSERT INTO public.game_challenges (id, game_id, challenge_date, xp_bonus, status) VALUES
('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000009', '2026-12-22', 20, 'published');

INSERT INTO public.courses (id, slug, title, summary, description, category, difficulty, pass_mark, xp_reward, health_related, status, final_game_id, author_name, version, references_text) VALUES
('b0000000-0000-4000-8000-000000000001', 'human-body-in-sport', 'Understanding the Human Body in Sport', 'Bones, muscles, joints, movement and basic biomechanics.', 'A proposed structured introduction to the human body in sporting activities. Lesson content and assessments remain subject to clinical review.', 'Anatomy', 'beginner', 80, 150, true, 'in_review', 'a0000000-0000-4000-8000-000000000003', 'VITO Physio content team', '0.1', 'Starting references: IOC athlete-health resources and peer-reviewed sports-medicine literature.'),
('b0000000-0000-4000-8000-000000000002', 'common-sports-injuries', 'Understanding Common Sports Injuries', 'Muscle, ligament, joint and tendon injuries, warning signs and assessment.', 'A proposed introduction to common sports injuries. This outline is not completed or clinically approved course material.', 'Injury education', 'beginner', 80, 150, true, 'in_review', 'a0000000-0000-4000-8000-000000000002', 'VITO Physio content team', '0.1', 'Starting references: British Journal of Sports Medicine and IOC sports-medicine resources.'),
('b0000000-0000-4000-8000-000000000003', 'injury-prevention-safety', 'Injury Prevention and Sports Safety', 'Preparation, movement control, training load and safer sporting environments.', 'A proposed sports-safety curriculum. Prevention programme detail and assessments require qualified clinical review.', 'Injury prevention', 'beginner', 80, 150, true, 'in_review', 'a0000000-0000-4000-8000-000000000007', 'VITO Physio content team', '0.1', 'Starting references: WHO physical activity guidance and FIFA injury-prevention resources.'),
('b0000000-0000-4000-8000-000000000004', 'sports-injury-first-response', 'Sports Injury First Response', 'Recognising injuries, immediate safety, emergency warnings and professional help.', 'A proposed first-response course. It will not provide individual diagnosis or return-to-play clearance.', 'First response', 'beginner', 80, 150, true, 'in_review', 'a0000000-0000-4000-8000-000000000007', 'VITO Physio content team', '0.1', 'Starting references: CDC concussion response and return-to-sport guidance.'),
('b0000000-0000-4000-8000-000000000005', 'understanding-sports-rehabilitation', 'Understanding Sports Rehabilitation', 'Recovery principles, progressive loading, function and return-to-sport decisions.', 'A proposed rehabilitation education curriculum, not a prescription for an injured user.', 'Rehabilitation', 'intermediate', 80, 180, true, 'in_review', 'a0000000-0000-4000-8000-000000000004', 'VITO Physio content team', '0.1', 'Starting references: peer-reviewed rehabilitation research and clinical consensus.'),
('b0000000-0000-4000-8000-000000000006', 'performance-and-recovery', 'Sports Performance and Recovery', 'Conditioning, sleep, hydration, nutrition, fatigue and healthy sporting habits.', 'A proposed performance and recovery curriculum. Lesson text and assessments require appropriate professional review.', 'Performance', 'beginner', 80, 150, true, 'in_review', null, 'VITO Physio content team', '0.1', 'Starting references: WHO physical activity guidance and IOC athlete-health resources.');

INSERT INTO public.course_modules (id, course_id, title, description, sort_order) VALUES
('bb000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Bones, muscles and joints', 'Core structures used in movement.', 1),
('bb000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Major muscle groups used in sports', 'Functional muscle-group overview.', 2),
('bb000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'How joints move', 'Common joint movements and terminology.', 3),
('bb000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'Basic biomechanics', 'Introductory movement principles.', 4),
('bb000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Sports-related anatomical terms', 'A shared vocabulary for learning.', 5),
('bb000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'Final Body Explorer challenge', 'Planned identification assessment.', 6),
('bb000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'Introduction to sports injuries', 'Definitions, mechanisms and basic classification.', 1),
('bb000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000002', 'Muscle injuries', 'Strains, symptoms and basic muscle anatomy.', 2),
('bb000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000002', 'Ligament injuries', 'Sprains, stability and common examples.', 3),
('bb000000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000002', 'Common joint injuries', 'Knee, ankle and shoulder injuries.', 4),
('bb000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000002', 'Recognising warning signs', 'When an athlete requires assessment or referral.', 5),
('bb000000-0000-4000-8000-000000000012', 'b0000000-0000-4000-8000-000000000002', 'Final knowledge assessment', 'Planned Injury Detective assessment.', 6),
('bb000000-0000-4000-8000-000000000013', 'b0000000-0000-4000-8000-000000000003', 'Warm-up and preparation', 'Preparation principles for sport.', 1),
('bb000000-0000-4000-8000-000000000014', 'b0000000-0000-4000-8000-000000000003', 'Strength and conditioning', 'Introductory conditioning principles.', 2),
('bb000000-0000-4000-8000-000000000015', 'b0000000-0000-4000-8000-000000000003', 'Movement control', 'Control and movement quality.', 3),
('bb000000-0000-4000-8000-000000000016', 'b0000000-0000-4000-8000-000000000003', 'Training load and recovery', 'Balancing training and recovery.', 4),
('bb000000-0000-4000-8000-000000000017', 'b0000000-0000-4000-8000-000000000003', 'Safe training environments', 'Common risks and safer settings.', 5),
('bb000000-0000-4000-8000-000000000018', 'b0000000-0000-4000-8000-000000000003', 'Final Sports Safety challenge', 'Planned prevention assessment.', 6),
('bb000000-0000-4000-8000-000000000019', 'b0000000-0000-4000-8000-000000000004', 'Recognising a possible injury', 'Observation and immediate recognition.', 1),
('bb000000-0000-4000-8000-000000000020', 'b0000000-0000-4000-8000-000000000004', 'Immediate safety considerations', 'Protecting people and the sporting environment.', 2),
('bb000000-0000-4000-8000-000000000021', 'b0000000-0000-4000-8000-000000000004', 'When to stop sporting activity', 'General stopping and escalation principles.', 3),
('bb000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000004', 'Emergency warning signs', 'Recognising when urgent help is needed.', 4),
('bb000000-0000-4000-8000-000000000023', 'b0000000-0000-4000-8000-000000000004', 'Medical assistance and referral', 'Professional assessment and referral principles.', 5),
('bb000000-0000-4000-8000-000000000024', 'b0000000-0000-4000-8000-000000000004', 'Final What Would You Do activity', 'Planned scenario assessment.', 6),
('bb000000-0000-4000-8000-000000000025', 'b0000000-0000-4000-8000-000000000005', 'Rehabilitation meaning and goals', 'What rehabilitation education covers.', 1),
('bb000000-0000-4000-8000-000000000026', 'b0000000-0000-4000-8000-000000000005', 'Recovery and tissue healing principles', 'Introductory recovery concepts.', 2),
('bb000000-0000-4000-8000-000000000027', 'b0000000-0000-4000-8000-000000000005', 'Strength, mobility and function', 'Functional recovery concepts.', 3),
('bb000000-0000-4000-8000-000000000028', 'b0000000-0000-4000-8000-000000000005', 'Progressive loading', 'General principles, not individual prescriptions.', 4),
('bb000000-0000-4000-8000-000000000029', 'b0000000-0000-4000-8000-000000000005', 'Monitoring progress', 'Learning how progress may be monitored.', 5),
('bb000000-0000-4000-8000-000000000030', 'b0000000-0000-4000-8000-000000000005', 'Return-to-sport decision-making', 'Professional decision-making principles.', 6),
('bb000000-0000-4000-8000-000000000031', 'b0000000-0000-4000-8000-000000000006', 'Physical conditioning', 'Introductory conditioning concepts.', 1),
('bb000000-0000-4000-8000-000000000032', 'b0000000-0000-4000-8000-000000000006', 'Sleep and recovery', 'Recovery habits and sleep.', 2),
('bb000000-0000-4000-8000-000000000033', 'b0000000-0000-4000-8000-000000000006', 'Hydration and basic nutrition', 'General sports-health learning topics.', 3),
('bb000000-0000-4000-8000-000000000034', 'b0000000-0000-4000-8000-000000000006', 'Fatigue and recovery', 'Understanding fatigue and recovery.', 4),
('bb000000-0000-4000-8000-000000000035', 'b0000000-0000-4000-8000-000000000006', 'Mental preparation and healthy habits', 'Healthy sporting routines and preparation.', 5),
('bb000000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000006', 'Final Sports Performance Quiz', 'Planned final assessment.', 6);
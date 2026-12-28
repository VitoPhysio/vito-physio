import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Gamepad2, Medal, Sparkles, Trophy, Zap, Brain, HeartPulse, ShieldCheck, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getGamesOverview } from '@/lib/games.functions';
import type { CourseSummary, GameSummary } from '@/lib/games';
import { GamesShell, GamesError, GamesMissing, gamesHead, gamesPanel } from '@/components/games/GamesShared';

const overview = () => queryOptions({ queryKey: ['games-overview'], queryFn: () => getGamesOverview() });

export const Route = createFileRoute('/_authenticated/games/')({
  validateSearch: (search: Record<string, unknown>): { category?: string } => typeof search['category'] === 'string' ? { category: search['category'] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(overview()),
  head: () => gamesHead('Games & Academy', 'Play, learn and challenge yourself with VITO Physio.'),
  errorComponent: GamesError,
  notFoundComponent: GamesMissing,
  component: GamesHome,
});

function GamesHome() {
  const { data } = useSuspenseQuery(overview());
  const { category } = Route.useSearch();
  const profile = data.profile;
  const publishedGames = data.games.filter((game) => game.status === 'published');
  const categories = [...new Set(publishedGames.map((game) => game.category))];
  const activeCategory = categories.includes(category ?? '') ? category : undefined;
  const games = publishedGames.filter((game) => !activeCategory || game.category === activeCategory);
  const courses = data.courses as CourseSummary[];

  return (
    <GamesShell home title="Play, learn and challenge yourself" subtitle="Understand your body. Play smarter. Recover better.">
      <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]" aria-label="Your Games overview">
        <article className="rounded-3xl bg-brand-gradient p-6 text-primary-foreground shadow-glow sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]">
              <Trophy className="size-4" /> Your game profile
            </div>
            <Sparkles className="size-5 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-6 text-5xl font-black tracking-tight">{profile.xp} <span className="text-xl">XP</span></p>
          <p className="mt-2 font-semibold">{profile.title} · Level {profile.level}</p>
          <progress aria-label="Progress to next level" value={profile.currentLevelXp} max={300} className="my-4 h-2.5 w-full accent-accent" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>Next level: {profile.nextLevelXp} XP remaining</span>
            <span>{profile.completedGames} games · {profile.badges} badges</span>
          </div>
        </article>

        <article className={`${gamesPanel} flex flex-col border-primary/30 bg-primary/5`}>
          <div className="flex items-center gap-2 font-bold text-accent"><Zap className="size-5" /> Daily challenge</div>
          {data.dailyChallenge?.game ? (
            <>
              <h2 className="mt-4 text-2xl font-black tracking-tight">{data.dailyChallenge.game.title}</h2>
              <p className="my-3 text-sm leading-6 text-muted-foreground">{data.dailyChallenge.game.description}</p>
              <p className="mb-5 text-sm font-semibold">{data.dailyChallenge.xp_bonus} bonus XP {data.dailyChallenge.completed ? '· Completed today' : ''}</p>
              <Button asChild className="mt-auto w-fit">
                <Link to="/games/$gameId" params={{ gameId: data.dailyChallenge.game.id }} search={{ challenge: data.dailyChallenge.id }}>
                  {data.dailyChallenge.completed ? 'Play again' : 'Start challenge'} <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <div className="my-auto py-6">
              <Gamepad2 className="mb-3 size-8 text-primary" />
              <p className="text-sm leading-6 text-muted-foreground">No challenge is scheduled today. Explore a game below and keep learning.</p>
            </div>
          )}
        </article>
      </section>

      <section aria-label="Explore Games">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight"><Gamepad2 className="size-6 text-primary" /> Explore Games</h2>
            <p className="mt-1 text-sm text-muted-foreground">Short activities with instant explanations and meaningful progress.</p>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">{games.length} published</span>
        </div>
        <nav aria-label="Game categories" className="mb-5 flex flex-wrap gap-2">
          <Button asChild size="sm" variant={!activeCategory ? 'default' : 'outline'}><Link to="/games" search={{}}>All</Link></Button>
          {categories.map((item) => <Button asChild key={item} size="sm" variant={activeCategory === item ? 'default' : 'outline'}><Link to="/games" search={{ category: item }}>{item}</Link></Button>)}
        </nav>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game: GameSummary) => {
            const Icon = /anatomy|body/i.test(game.category + game.title) ? Brain : /injur/i.test(game.category + game.title) ? HeartPulse : /safe|prevent/i.test(game.category + game.title) ? ShieldCheck : /rehab|recover/i.test(game.category + game.title) ? Activity : Trophy;
            const attempts = (data.recent as { game_id: string; percentage: number }[]).filter((attempt) => attempt.game_id === game.id);
            return (
            <article key={game.id} className={`${gamesPanel} group flex flex-col hover:shadow-card-lift`}>
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wide text-accent">{game.category}</span>
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <Icon className="size-5" />
                </div>
              </div>
              <h3 className="mt-3 text-xl font-black tracking-tight">{game.title}</h3>
              <p className="mt-1 text-xs font-semibold capitalize text-muted-foreground">{game.difficulty} · {game.game_type.replaceAll('_', ' ')}</p>
              <p className="my-4 flex-1 text-sm leading-6 text-muted-foreground">{game.description}</p>
              <p className="mb-3 text-xs font-semibold text-primary">{attempts.length ? `Completed · Recent best ${Math.max(...attempts.map((attempt) => attempt.percentage))}%` : 'Ready to play'}</p>
              <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
                <span className="text-sm font-bold">Up to {game.xp_reward} XP</span>
                <Button asChild size="sm"><Link to="/games/$gameId" params={{ gameId: game.id }}>Play <ArrowRight /></Link></Button>
              </div>
            </article>
          ); })}
        </div>
        {games.length === 0 && <p className={gamesPanel}>No games are published yet.</p>}
      </section>

      <section aria-label="Vito Academy">
        <div className="mb-4">
          <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight"><BookOpen className="size-6 text-primary" /> Vito Academy</h2>
          <p className="mt-1 text-sm text-muted-foreground">Structured courses and completion badges. Health courses remain drafts until clinical approval.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <article key={course.id} className={`${gamesPanel} flex flex-col`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${course.status === 'published' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'}`}>
                  {course.status === 'published' ? 'Ready to learn' : 'Editorial draft'}
                </span>
                <BookOpen className="size-5 text-accent" />
              </div>
              <h3 className="mt-4 text-lg font-black tracking-tight">{course.title}</h3>
              <p className="mt-1 text-xs font-semibold capitalize text-muted-foreground">{course.difficulty} · Pass mark {course.pass_mark}%</p>
              <p className="my-4 flex-1 text-sm leading-6 text-muted-foreground">{course.summary}</p>
              <Button asChild variant="outline" size="sm" className="mt-auto w-fit">
                <Link to="/academy/$courseId" params={{ courseId: course.id }}>
                  {course.status === 'published' ? 'Open course' : 'View course draft'} <ArrowRight />
                </Link>
              </Button>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className={gamesPanel}>
          <h2 className="mb-1 flex items-center gap-2 text-xl font-black"><Medal className="size-5 text-accent" /> Leaderboard</h2>
          <p className="mb-4 text-xs leading-5 text-muted-foreground">Anonymous player aliases protect account identities. Focus on your own improvement.</p>
          <ol className="space-y-3">
            {data.leaderboard.map((row, index) => (
              <li key={row.user_id} className={`flex items-center justify-between gap-3 rounded-2xl p-3 text-sm ${row.isMe ? 'bg-primary/10 font-semibold' : 'bg-secondary'}`}>
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-xs font-black">{index + 1}</span>
                  <span className="truncate">{row.isMe ? 'You' : row.display_alias}</span>
                </span>
                <strong className="shrink-0">{row.total_xp} XP</strong>
              </li>
            ))}
          </ol>
          {data.leaderboard.length === 0 && <p className="text-sm text-muted-foreground">Complete a game to start earning XP.</p>}
        </article>

        <article className={gamesPanel}>
          <h2 className="mb-4 text-xl font-black">Your recent progress</h2>
          <div className="space-y-1">
            {(data.recent as { id: string; game_id: string; percentage: number; xp_earned: number }[]).map((attempt) => (
              <div key={attempt.id} className="flex items-center justify-between gap-3 border-b py-3 text-sm last:border-0">
                <span className="min-w-0 truncate">{data.games.find((game) => game.id === attempt.game_id)?.title ?? 'Game'}</span>
                <span className="shrink-0 font-semibold">{attempt.percentage}% · {attempt.xp_earned} XP</span>
              </div>
            ))}
          </div>
          {data.recent.length === 0 && <p className="text-sm text-muted-foreground">Your completed activities will appear here.</p>}

        </article>
      </section>
    </GamesShell>
  );
}

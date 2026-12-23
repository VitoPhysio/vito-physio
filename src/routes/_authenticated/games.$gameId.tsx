import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getGameDetail } from '@/lib/games.functions';
import { GamePlayer } from '@/components/games/GamePlayer';
import { GamesError, GamesMissing, gamesHead } from '@/components/games/GamesShared';
const detail = (id: string) => queryOptions({ queryKey: ['game', id], queryFn: () => getGameDetail({ data: { id } }) });
export const Route = createFileRoute('/_authenticated/games/$gameId')({ validateSearch: (s: Record<string, unknown>): { challenge?: string; course?: string } => ({ ...(typeof s['challenge'] === 'string' ? { challenge: s['challenge'] } : {}), ...(typeof s['course'] === 'string' ? { course: s['course'] } : {}) }), loader: ({ context, params }) => context.queryClient.ensureQueryData(detail(params.gameId)), head: () => gamesHead('Play & learn', 'Interactive sports education with explanations and personal progress.'), errorComponent: GamesError, notFoundComponent: GamesMissing, component: GamePage });
function GamePage() { const { gameId } = Route.useParams(); const search = Route.useSearch(); const { data } = useSuspenseQuery(detail(gameId)); return <GamePlayer key={gameId} detail={data} challengeId={search.challenge ?? null} courseId={search.course ?? null} />; }

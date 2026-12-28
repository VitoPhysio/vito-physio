import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getGamesAdmin } from '@/lib/games.functions';
import { GamesAdmin } from '@/components/games/GamesAdmin';
import { GamesError, GamesMissing, gamesHead } from '@/components/games/GamesShared';
const admin = () => queryOptions({ queryKey: ['games-admin'], queryFn: () => getGamesAdmin() });
export const Route = createFileRoute('/_authenticated/games-admin')({ validateSearch: (search: Record<string, unknown>): { section?: string; q?: string; status?: string; category?: string; difficulty?: string } => Object.fromEntries(['section', 'q', 'status', 'category', 'difficulty'].flatMap((key) => typeof search[key] === 'string' ? [[key, search[key]]] : [])), loader: ({ context }) => context.queryClient.ensureQueryData(admin()), head: () => gamesHead('Games administration', 'Manage VITO games, Academy courses and clinically reviewed education.'), errorComponent: GamesError, notFoundComponent: GamesMissing, component: AdminPage });
function AdminPage() { const { data } = useSuspenseQuery(admin()); return <GamesAdmin data={data} />; }

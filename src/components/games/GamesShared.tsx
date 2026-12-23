import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ArrowLeft, Gamepad2 } from 'lucide-react';
export const gamesPanel = 'rounded-2xl border bg-card p-5 shadow-sm';
export function GamesShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-3"><Link to="/games" className="flex items-center gap-2 text-sm font-semibold text-primary"><Gamepad2 className="size-5" /> VITO Games</Link><Link to="/" className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Home</Link></div><header><p className="text-xs font-bold uppercase tracking-widest text-accent">Learn through play</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-muted-foreground">{subtitle}</p></header>{children}<p className="rounded-xl bg-secondary p-4 text-xs leading-5 text-muted-foreground">For education, not diagnosis or individual treatment. Games never replace professional assessment or provide return-to-play clearance.</p></main>;
}
export function GamesError({ error }: { error: unknown }) {
  return <div className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Games unavailable</h1><p className="my-4">{error instanceof Error ? error.message : 'Please try again.'}</p><Link to="/games" className="text-primary underline">Return to Games</Link></div>;
}
export function GamesMissing() { return <div className="p-8">This activity was not found. <Link to="/games" className="text-primary underline">Explore Games</Link></div>; }
export function gamesHead(title: string, description: string) { return { meta: [{ title: `${title} | VITO Physio` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} | VITO Physio` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }; }

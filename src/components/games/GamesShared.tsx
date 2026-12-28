import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ArrowLeft, Gamepad2, ShieldCheck } from 'lucide-react';

export const gamesPanel = 'rounded-3xl border bg-card p-5 shadow-sm transition-shadow sm:p-6';

export function GamesShell({ title, subtitle, children, home = false }: { title: string; subtitle: string; children: ReactNode; home?: boolean }) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-7 px-4 py-6 sm:px-6 sm:py-8">
      <nav className="flex items-center justify-between gap-3" aria-label="Games navigation">
        <Link to="/games" className="flex items-center gap-2 text-sm font-bold text-primary">
          <Gamepad2 className="size-5" /> VITO Games
        </Link>
        <Link to="/" className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Home
        </Link>
      </nav>
      <header className={home ? "relative overflow-hidden rounded-3xl border bg-hero-glow p-6 sm:p-8" : "border-b pb-5"}>
        {home && <div aria-hidden="true" className="absolute -right-10 -top-14 size-44 rounded-full bg-accent/10 blur-2xl" />}
        <div className="relative">
          {home && <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground shadow-glow">
            <Gamepad2 className="size-6" />
          </div>}
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Learn through play</p>
          <h1 className={home ? "mt-2 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl" : "mt-2 max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl"}>{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{subtitle}</p>
        </div>
      </header>
      {children}
      <p className="flex items-start gap-3 rounded-2xl bg-secondary p-4 text-xs leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>For education, not diagnosis or individual treatment. Games never replace professional assessment or provide return-to-play clearance.</span>
      </p>
    </main>
  );
}

export function GamesError({ error }: { error: unknown }) {
  return <div className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Games unavailable</h1><p className="my-4">{error instanceof Error ? error.message : 'Please try again.'}</p><Link to="/games" className="text-primary underline">Return to Games</Link></div>;
}

export function GamesMissing() {
  return <div className="p-8">This activity was not found. <Link to="/games" className="text-primary underline">Explore Games</Link></div>;
}

export function gamesHead(title: string, description: string) {
  return { meta: [{ title: `${title} | VITO Physio` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} | VITO Physio` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] };
}

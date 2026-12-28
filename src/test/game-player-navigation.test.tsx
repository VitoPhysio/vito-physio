import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GamePlayer } from '@/components/games/GamePlayer';
import type { getGameDetail } from '@/lib/games.functions';
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
vi.mock('@/lib/games.functions', () => ({
  startGameSession: vi.fn(async () => ({ id: 'session', expires_at: new Date(Date.now() + 3600000).toISOString() })),
  submitGameAttempt: vi.fn(), checkGameAnswer: vi.fn(),
}));
afterEach(cleanup);
const detail = {
  game: { id: 'game', title: 'Sports practice', description: 'Learn sporting facts.', instructions: 'Select an answer.', difficulty: 'beginner', xp_reward: 20, status: 'published', health_related: false },
  bestPercentage: 0,
  questions: [
    { id: 'one', prompt: 'First sporting question?', question_type: 'multiple_choice', content: { options: ['First choice', 'Other choice'] } },
    { id: 'two', prompt: 'Second sporting question?', question_type: 'multiple_choice', content: { options: ['Second choice', 'Another choice'] } },
  ],
} as unknown as Awaited<ReturnType<typeof getGameDetail>>;
describe('Focused game navigation', () => {
  it('shows one question, preserves a selected answer when navigating back, and requires every answer before finishing', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(<QueryClientProvider client={client}><GamePlayer detail={detail} challengeId={null} courseId={null} /></QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(await screen.findByRole('heading', { name: '1. First sporting question?' })).toBeTruthy();
    expect(screen.queryByText('Second sporting question?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Finish & save score' })).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'First choice' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    expect(screen.getByRole('heading', { name: '2. Second sporting question?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Second choice' }));
    expect(screen.getByRole('button', { name: 'Next question' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Finish & save score' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('radio', { name: 'First choice' })).toBeChecked();
  });
});

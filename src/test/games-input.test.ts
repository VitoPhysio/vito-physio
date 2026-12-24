import { describe, expect, it } from 'vitest';
import { courseInput, gameInput } from '@/lib/games-input';

const game = {
  title: 'Sports knowledge', description: 'Learn sporting concepts safely.', category: 'Sports',
  gameType: 'multiple_choice', difficulty: 'beginner', instructions: 'Choose the correct answer.',
  xpReward: 20, healthRelated: true, status: 'draft', version: '1.0-draft',
  questions: [{ questionType: 'multiple_choice', prompt: 'Choose the safe response?', content: { options: ['Seek help', 'Ignore pain'], correct: 'Seek help' } }],
};
const course = {
  title: 'Sports education', summary: 'Learn sporting health concepts safely.', category: 'Sports health',
  difficulty: 'beginner', passMark: 80, xpReward: 150, healthRelated: true, status: 'draft',
  version: '1.0-draft', modules: [{ title: 'Recognise and refer', lessons: [{ title: 'When to seek help', content: 'Educational draft, not individual clinical advice.' }] }],
};

describe('Games editorial draft validation', () => {
  it('keeps a course draft editable with the requested 80% passing mark', () => {
    expect(courseInput.parse(course).passMark).toBe(80);
    expect(courseInput.parse(course).modules[0]?.lessons[0]?.content).toContain('Educational draft');
  });
  it('does not let the draft-saving operation publish a course', () => {
    expect(courseInput.safeParse({ ...course, status: 'published' }).success).toBe(false);
  });
  it('does not let the game builder bypass the publishing operation', () => {
    expect(gameInput.safeParse({ ...game, status: 'published' }).success).toBe(false);
  });
  it('requires a multiple-choice answer to belong to its choices', () => {
    expect(gameInput.safeParse(game).success).toBe(true);
    expect(gameInput.safeParse({ ...game, questions: [{ ...game.questions[0], content: { options: ['Seek help', 'Ignore pain'], correct: 'Keep playing' } }] }).success).toBe(false);
  });
});
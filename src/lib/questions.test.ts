import { describe, expect, it } from 'vitest';
import { DIARY_QUESTIONS, pickRandomQuestions } from './questions';

describe('questions', () => {
  it('has a large question bank', () => {
    expect(DIARY_QUESTIONS.length).toBeGreaterThanOrEqual(40);
  });

  it('picks unique questions', () => {
    const picked = pickRandomQuestions(3, ['a', 'b', 'c', 'd'], () => 0);
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
  });

  it('never repeats within a pick', () => {
    for (let i = 0; i < 20; i++) {
      expect(new Set(pickRandomQuestions(5)).size).toBe(5);
    }
  });

  it('is limited by the bank size', () => {
    expect(pickRandomQuestions(10, ['a', 'b'])).toHaveLength(2);
  });
});

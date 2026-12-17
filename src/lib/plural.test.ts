import { describe, expect, it } from 'vitest';
import { pluralRu } from './plural';

describe('pluralRu', () => {
  it('declines по-русски', () => {
    expect(pluralRu(1, ['день', 'дня', 'дней'])).toBe('день');
    expect(pluralRu(2, ['день', 'дня', 'дней'])).toBe('дня');
    expect(pluralRu(5, ['день', 'дня', 'дней'])).toBe('дней');
    expect(pluralRu(11, ['день', 'дня', 'дней'])).toBe('дней');
    expect(pluralRu(21, ['день', 'дня', 'дней'])).toBe('день');
    expect(pluralRu(24, ['день', 'дня', 'дней'])).toBe('дня');
    expect(pluralRu(0, ['день', 'дня', 'дней'])).toBe('дней');
  });
});

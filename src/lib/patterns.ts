/** Days needed on each side before a comparison is worth showing. */
export const MIN_DAYS = 5;

export interface Pattern { id: string; title: string; with: number; without: number; daysWith: number; daysWithout: number }

/**
 * Compares mood on days a habit was done with days it was not. This is a
 * plain difference in averages, so the interface calls it a pattern, not a cause.
 */
export function moodPatterns(moods: Map<string, number>, habits: { id: string; title: string; since: string; days: Iterable<string> }[]): Pattern[] {
  const mean = (list: number[]) => Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10;
  return habits
    .flatMap(({ id, title, since, days }) => {
      const done = new Set(days);
      const rated = [...moods].filter(([day]) => day >= since);
      const yes = rated.filter(([day]) => done.has(day)).map(([, mood]) => mood);
      const no = rated.filter(([day]) => !done.has(day)).map(([, mood]) => mood);
      if (yes.length < MIN_DAYS || no.length < MIN_DAYS) return [];
      return [{ id, title, with: mean(yes), without: mean(no), daysWith: yes.length, daysWithout: no.length }];
    })
    .sort((a, b) => Math.abs(b.with - b.without) - Math.abs(a.with - a.without));
}

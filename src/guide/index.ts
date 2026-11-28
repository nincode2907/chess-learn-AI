// The handbook: parts in reading order, lookups, and the one-page summary.
import type { GuideLesson, GuidePart } from './types.ts';
import { CHEATSHEET } from './cheatsheet.ts';

const modules = import.meta.glob<{ default: GuidePart }>('./parts/*.ts', { eager: true });
const ORDER = ['foundation', 'thinking', 'opening', 'tactics', 'strategy', 'endgame', 'mindset'];

// Files starting with "_" are format samples, not content.
const all = Object.entries(modules)
  .filter(([path]) => !path.includes('/_'))
  .map(([, m]) => m.default)
  .filter((p) => p && Array.isArray(p.lessons));

export const PARTS: GuidePart[] = all.sort((a, b) => {
  const ia = ORDER.indexOf(a.id);
  const ib = ORDER.indexOf(b.id);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});

export const LESSONS: { part: GuidePart; lesson: GuideLesson }[] = PARTS.flatMap((part) => part.lessons.map((lesson) => ({ part, lesson })));

const byConcept = new Map<string, string>();
for (const { lesson } of LESSONS) for (const c of lesson.concepts ?? []) if (!byConcept.has(c)) byConcept.set(c, lesson.id);

/** The lesson that explains a concept from src/core/concepts.ts, if any. */
export function lessonForConcept(conceptId: string): string | null {
  return byConcept.get(conceptId) ?? null;
}

export { CHEATSHEET };
export const CHEATSHEET_ID = 'cheatsheet';

import { Verb, Word } from '../types';

/**
 * Draw a random verb based on rules.
 * Candidates are: all verbs - learned verbs - verbs that already appeared in this round.
 * Supports filtering by Group (1, 2, 3)
 */
export function drawRandomVerb(
  allVerbs: Verb[],
  learnedMap: Record<string, boolean>,
  appearedIds: Set<string>,
  groupsFilter: (1 | 2 | 3)[]
): Verb | null {
  // Filter by group first
  let candidates = allVerbs;
  if (groupsFilter.length > 0) {
    candidates = candidates.filter(v => groupsFilter.includes(v.group));
  }

  // Filter out learned ones
  candidates = candidates.filter(v => !learnedMap[v.id]);

  // Filter out already appeared ones
  const finalCandidates = candidates.filter(v => !appearedIds.has(v.id));

  // If no candidates left but we have candidate pool, we might have exhausted this round.
  // We return null so the caller can trigger a round reset or display completed state.
  if (finalCandidates.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * finalCandidates.length);
  return finalCandidates[randomIndex];
}

/**
 * Draw a random word based on rules.
 */
export function drawRandomWord(
  allWords: Word[],
  learnedMap: Record<string, boolean>,
  appearedIds: Set<string>,
  lessonsFilter: string[]
): Word | null {
  // Filter by lesson first
  let candidates = allWords;
  if (lessonsFilter.length > 0) {
    candidates = candidates.filter(w => w.lesson && lessonsFilter.includes(w.lesson));
  }

  // Filter out learned ones
  candidates = candidates.filter(w => !learnedMap[w.id]);

  // Filter out already appeared ones
  const finalCandidates = candidates.filter(w => !appearedIds.has(w.id));

  if (finalCandidates.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * finalCandidates.length);
  return finalCandidates[randomIndex];
}

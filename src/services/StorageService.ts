import { Verb, Word } from '../types';
import { parseVerbsTxt, parseWordsTxt } from '../utils/TxtParser';
import { DEFAULT_VERBS_TXT, DEFAULT_WORDS_TXT } from '../utils/defaultData';

const KEYS = {
  VERBS: 'jla_verbs_list',
  WORDS: 'jla_words_list',
  LEARNED_VERBS: 'jla_learned_verbs',
  LEARNED_WORDS: 'jla_learned_words',
  REVIEW_VERBS: 'jla_review_verbs',
  REVIEW_WORDS: 'jla_review_words',
};

export function getVerbs(): Verb[] {
  const data = localStorage.getItem(KEYS.VERBS);
  if (!data) {
    // No default data - return empty array
    return [];
  }
  return JSON.parse(data);
}

export function saveVerbs(verbs: Verb[]): void {
  localStorage.setItem(KEYS.VERBS, JSON.stringify(verbs));
}

export function getWords(): Word[] {
  const data = localStorage.getItem(KEYS.WORDS);
  if (!data) {
    // No default data - return empty array
    return [];
  }
  return JSON.parse(data);
}

export function saveWords(words: Word[]): void {
  localStorage.setItem(KEYS.WORDS, JSON.stringify(words));
}

export function getLearnedVerbs(): Record<string, boolean> {
  const data = localStorage.getItem(KEYS.LEARNED_VERBS);
  return data ? JSON.parse(data) : {};
}

export function saveLearnedVerbs(map: Record<string, boolean>): void {
  localStorage.setItem(KEYS.LEARNED_VERBS, JSON.stringify(map));
}

export function getLearnedWords(): Record<string, boolean> {
  const data = localStorage.getItem(KEYS.LEARNED_WORDS);
  return data ? JSON.parse(data) : {};
}

export function saveLearnedWords(map: Record<string, boolean>): void {
  localStorage.setItem(KEYS.LEARNED_WORDS, JSON.stringify(map));
}

export function getReviewVerbs(): string[] {
  const data = localStorage.getItem(KEYS.REVIEW_VERBS);
  return data ? JSON.parse(data) : [];
}

export function saveReviewVerbs(list: string[]): void {
  localStorage.setItem(KEYS.REVIEW_VERBS, JSON.stringify(list));
}

export function getReviewWords(): string[] {
  const data = localStorage.getItem(KEYS.REVIEW_WORDS);
  return data ? JSON.parse(data) : [];
}

export function saveReviewWords(list: string[]): void {
  localStorage.setItem(KEYS.REVIEW_WORDS, JSON.stringify(list));
}

export function addVerbToReview(id: string): void {
  const list = getReviewVerbs();
  if (!list.includes(id)) {
    list.push(id);
    saveReviewVerbs(list);
  }
}

export function addWordToReview(id: string): void {
  const list = getReviewWords();
  if (!list.includes(id)) {
    list.push(id);
    saveReviewWords(list);
  }
}

export function removeVerbFromReview(id: string): void {
  const list = getReviewVerbs();
  const filtered = list.filter(item => item !== id);
  saveReviewVerbs(filtered);
}

export function removeWordFromReview(id: string): void {
  const list = getReviewWords();
  const filtered = list.filter(item => item !== id);
  saveReviewWords(filtered);
}

export function markVerbAsLearned(id: string, learned: boolean): void {
  const map = getLearnedVerbs();
  if (learned) {
    map[id] = true;
  } else {
    delete map[id];
  }
  saveLearnedVerbs(map);
}

export function markWordAsLearned(id: string, learned: boolean): void {
  const map = getLearnedWords();
  if (learned) {
    map[id] = true;
  } else {
    delete map[id];
  }
  saveLearnedWords(map);
}

export function resetAllData(): void {
  saveVerbs([]);
  saveWords([]);
  localStorage.removeItem(KEYS.LEARNED_VERBS);
  localStorage.removeItem(KEYS.LEARNED_WORDS);
  localStorage.removeItem(KEYS.REVIEW_VERBS);
  localStorage.removeItem(KEYS.REVIEW_WORDS);
}

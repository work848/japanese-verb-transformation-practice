import { Verb, Word } from '../types';
import { conjugateVerb } from './VerbTransformer';

/**
 * Parses verbs from the ultra-minimal 2-line text layout.
 * Each verb block has 2 lines:
 * Line 1: Kana pronunciation of dictionary form, e.g. "うちあげる"
 * Line 2: Dictionary form and group number, e.g. "打ち上げる　2"
 */
export function parseMinimalVerbsTxt(text: string): Verb[] {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const verbs: Verb[] = [];

  let i = 0;
  while (i < lines.length) {
    const currentLine = lines[i];

    // If the line looks like a separator or contains empty/invalid data, skip
    if (currentLine.match(/^[0-9\-=\s_]+$/) || currentLine.includes('ーー')) {
      i++;
      continue;
    }

    if (i + 1 < lines.length) {
      const line1 = currentLine; // e.g. "うちあげる" (dictionary pronunciation)
      const line2 = lines[i + 1]; // e.g. "打ち上げる　2" (dictionary form + category)

      const parts = line2.split(/[\s　]+/).filter(Boolean);
      if (parts.length >= 2) {
        const dictionary = parts[0] || '';
        const groupStr = parts[1] || '1';

        // Clean group indicator to find 1, 2, or 3
        const cleanGroup = groupStr.replace(/[^1-3１-３]/g, '');
        const groupNum = (cleanGroup === '2' || cleanGroup === '２' ? 2 : (cleanGroup === '3' || cleanGroup === '３' ? 3 : 1)) as 1 | 2 | 3;

        // Create internal draft verbs to run through our conjugateVerb engine
        const draftVerbKanji: Verb = {
          id: '',
          kana: '',
          kanji: '',
          group: groupNum,
          dictionary: dictionary,
          teForm: '',
          taForm: '',
          meaning: '',
        };

        const draftVerbKana: Verb = {
          id: '',
          kana: '',
          kanji: '',
          group: groupNum,
          dictionary: line1,
          teForm: '',
          taForm: '',
          meaning: '',
        };

        const conjKanji = conjugateVerb(draftVerbKanji);
        const conjKana = conjugateVerb(draftVerbKana);

        // Derive standard attributes (masu/polite forms, te-form, ta-form)
        const politeKanji = conjKanji['ます形'] || `${dictionary}ます`;
        const politeKana = conjKana['ます形'] || `${line1}ます`;
        const teForm = conjKanji['て形'] || '';
        const taForm = conjKanji['过去形'] || '';

        verbs.push({
          id: `v_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          kana: politeKana,
          kanji: politeKanji,
          group: groupNum,
          dictionary: dictionary,
          teForm: teForm,
          taForm: taForm,
          meaning: dictionary, // Default meaning as the dictionary form self
        });

        i += 2; // Move next
        continue;
      }
    }

    i++;
  }

  return verbs;
}

/**
 * Checks if a string contains ONLY Hiragana, Katakana, spaces, prolonged sound marks, and basic punctuation.
 * If yes, it is treated as a pure phonetic reading.
 */
function isPurePhonetic(str: string): boolean {
  const clean = str.trim();
  if (!clean) return false;
  // Hiragana range: \u3040-\u309f
  // Katakana range: \u30a0-\u30ff
  // Spaces, middle dots, long-vowel markers: \s \u30fb \u30fc
  return /^[\u3040-\u309f\u30a0-\u30ff\s　\-・ー]+$/.test(clean);
}

/**
 * Parses verbs from the structured text layout.
 * Each verb block typically has 3 lines:
 * Line 1: Kana polite, e.g. "いきます"
 * Line 2: Kanji, Group, Dictionary, Te, Ta, e.g. "行きます　１　行く　行って　行った"
 * Line 3: Meaning, e.g. "去"
 */
export function parseVerbsTxt(text: string): Verb[] {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const verbs: Verb[] = [];

  let i = 0;
  while (i < lines.length) {
    const currentLine = lines[i];

    // If the line looks like a separator or contains no Japanese chars, skip
    if (currentLine.match(/^[0-9\-=\s_]+$/) || currentLine.includes('ーー')) {
      i++;
      continue;
    }

    // Attempt to read next 2 lines
    if (i + 2 < lines.length) {
      const kanaLine = currentLine;
      const kanjiInfoLine = lines[i + 1];
      const meaningLine = lines[i + 2];

      // Parse line 2: e.g. "行きます　１　行く　行って　行った"
      const parts = kanjiInfoLine.split(/[\s　]+/).filter(Boolean);

      if (parts.length >= 2) {
        const kanji = parts[0] || '';
        const groupStr = parts[1] || '1';
        
        // Clean group indicator
        const cleanGroup = groupStr.replace(/[^1-3１-３]/g, '');
        const groupNum = cleanGroup === '2' || cleanGroup === '２' ? 2 : (cleanGroup === '3' || cleanGroup === '３' ? 3 : 1);

        const dictionary = parts[2] || '';
        const teForm = parts[3] || '';
        const taForm = parts[4] || '';

        // Clean kana line (e.g. remove trailing group numbers if any)
        const cleanKana = kanaLine.split(/[\s　]+/)[0] || '';

        verbs.push({
          id: `v_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          kana: cleanKana,
          kanji: kanji,
          group: groupNum as 1 | 2 | 3,
          dictionary: dictionary,
          teForm: teForm,
          taForm: taForm,
          meaning: meaningLine,
        });

        i += 3; // Advance by 3 lines
        continue;
      }
    }

    i++;
  }

  return verbs;
}

/**
 * Parses normal words from structured lines.
 * Each word block has 3 lines:
 * Line 1: Kana pronunciation, e.g. "いきます"
 * Line 2: Kanji form, e.g. "行きます"
 * Line 3: Chinese meaning, e.g. "去"
 */
export function parseWordsTxt(text: string): Word[] {
  const lines = text.split('\n').map(l => l.trim());
  const words: Word[] = [];
  let currentLesson = '默认词库';

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line) {
      i++;
      continue;
    }

    // Check if line is a lesson separator, e.g. "６６６６" or "88888" or "12 12"
    if (line.match(/^[0-9１-９\s　\-_—]+$/)) {
      const cleaned = line.replace(/[\s　\-_—]+/g, '');
      if (cleaned.length > 0) {
        currentLesson = `第 ${cleaned} 课`;
      }
      i++;
      continue;
    }

    // Attempt to read next 2 lines for 3-line format
    if (i + 2 < lines.length) {
      const kanaLine = line;
      const kanjiLine = lines[i + 1];
      const meaningLine = lines[i + 2];

      // Validate that we have a proper 3-line word entry
      // Kana line should be phonetic, kanji line should contain kanji or be different from kana
      if (isPurePhonetic(kanaLine) && !meaningLine.match(/^[0-9１-９\s　\-_—]+$/)) {
        words.push({
          id: `w_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          kana: kanaLine,
          kanji: kanjiLine,
          meaning: meaningLine,
          lesson: currentLesson,
        });

        i += 3; // Advance by 3 lines
        continue;
      }
    }

    i++;
  }

  return words;
}

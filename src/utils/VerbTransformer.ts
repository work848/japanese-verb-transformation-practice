import { Verb } from '../types';

const I_TO_U: Record<string, string> = {
  'い': 'う', 'き': 'く', 'ぎ': 'ぐ', 'し': 'す', 'ち': 'つ',
  'に': 'ぬ', 'ひ': 'ふ', 'び': 'ぶ', 'ぴ': 'ぷ', 'み': 'む', 'り': 'る'
};

export function getDictionaryKana(verb: Verb): string {
  const kana = (verb.kana || '').trim();
  const group = Number(verb.group) as 1 | 2 | 3;
  if (!kana) return verb.dictionary || '';

  if (group === 2) {
    if (kana.endsWith('ます')) {
      return kana.slice(0, -2) + 'る';
    }
    return kana;
  }

  if (group === 3) {
    if (kana.endsWith('します')) {
      return kana.slice(0, -3) + 'する';
    }
    if (kana === 'きます' || kana.endsWith('きます')) {
      return kana.slice(0, -3) + 'くる';
    }
    return verb.dictionary || kana;
  }

  if (group === 1) {
    if (kana.endsWith('ます')) {
      const stem = kana.slice(0, -2);
      const lastChar = stem.slice(-1);
      const prefix = stem.slice(0, -1);
      const uChar = I_TO_U[lastChar];
      if (uChar) {
        return prefix + uChar;
      }
    }
    return kana;
  }

  return verb.dictionary || kana;
}

const HIRAGANA_COLUMNS: Record<string, { a: string; i: string; u: string; e: string; o: string }> = {
  'う': { a: 'わ', i: 'い', u: 'う', e: 'え', o: 'お' },
  'く': { a: 'か', i: 'き', u: 'く', e: 'け', o: 'こ' },
  'ぐ': { a: 'が', i: 'ぎ', u: 'ぐ', e: 'げ', o: 'ご' },
  'す': { a: 'さ', i: 'し', u: 'す', e: 'せ', o: 'そ' },
  'つ': { a: 'た', i: 'ち', u: 'つ', e: 'て', o: 'と' },
  'ぬ': { a: 'な', i: 'に', u: 'ぬ', e: 'ね', o: 'の' },
  'ぶ': { a: 'ば', i: 'び', u: 'ぶ', e: 'べ', o: 'ぼ' },
  'む': { a: 'ま', i: 'み', u: 'む', e: 'め', o: 'も' },
  'る': { a: 'ら', i: 'り', u: 'る', e: 'れ', o: 'ろ' },
};

export function conjugateVerb(verb: Verb): Record<string, string> {
  const dictionary = (verb.dictionary || '').trim();
  const group = Number(verb.group) as 1 | 2 | 3;
  const result: Record<string, string> = {};

  if (!dictionary) {
    return result;
  }

  // --- Irregular / Specific pre-parsed overrides as fallback ---
  // If the data source explicitly holds teForm or taForm, we respect it,
  // but if not, we use our engine rules.
  const teForm = verb.teForm ? verb.teForm.trim() : '';
  const taForm = verb.taForm ? verb.taForm.trim() : '';

  // 1. Group 3 Verbs
  if (group === 3 || dictionary === 'する' || dictionary.endsWith('する') || dictionary === '来る' || dictionary.endsWith('来る') || dictionary.endsWith('くる')) {
    if (dictionary.endsWith('する')) {
      const stem = dictionary.slice(0, -2);
      result['否定形'] = stem + 'しない';
      result['过去形'] = stem + 'した';
      result['过去否定形'] = stem + 'しなかった';
      result['ます形'] = stem + 'します';
      result['ません'] = stem + 'しません';
      result['ました'] = stem + 'しました';
      result['ませんでした'] = stem + 'しませんでした';
      result['て形'] = stem + 'して';
      result['命令形'] = stem + 'しろ';
      result['意志形'] = stem + 'しよう';
      result['可能形'] = stem + 'できる';
      result['被动形'] = stem + 'される';
      result['使役形'] = stem + 'させる';
      result['ば形'] = stem + 'すれば';
    } else {
      // 来る (くる)
      const isKanji = dictionary.endsWith('来る');
      const stem = isKanji ? dictionary.slice(0, -2) : dictionary.slice(0, -2); // prefix
      if (isKanji) {
        result['否定形'] = stem + '来ない';
        result['过去形'] = stem + '来た';
        result['过去否定形'] = stem + '来なかった';
        result['ます形'] = stem + '来ます';
        result['ません'] = stem + '来ません';
        result['ました'] = stem + '来ました';
        result['ませんでした'] = stem + '来ませんでした';
        result['て形'] = stem + '来て';
        result['命令形'] = stem + '来い';
        result['意志形'] = stem + '来よう';
        result['可能形'] = stem + '来られる';
        result['被动形'] = stem + '来られる';
        result['使役形'] = stem + '来させる';
        result['ば形'] = stem + '来れば';
      } else {
        result['否定形'] = stem + 'こない';
        result['过去形'] = stem + 'きた';
        result['过去否定形'] = stem + 'こなかった';
        result['ます形'] = stem + 'きます';
        result['ません'] = stem + 'きません';
        result['ました'] = stem + 'きました';
        result['ませんでした'] = stem + 'きませんでした';
        result['て形'] = stem + 'きて';
        result['命令形'] = stem + 'こい';
        result['意志形'] = stem + 'こよう';
        result['可能形'] = stem + 'こられる';
        result['被动形'] = stem + 'こられる';
        result['使役形'] = stem + 'こさせる';
        result['ば形'] = stem + 'くれば';
      }
    }

    // Apply exact explicit database content if available
    if (teForm) result['て形'] = teForm;
    if (taForm) result['过去形'] = taForm;

    return result;
  }

  // 2. Group 2 Verbs (る Verbs)
  if (group === 2) {
    const stem = dictionary.endsWith('る') ? dictionary.slice(0, -1) : dictionary;
    result['否定形'] = stem + 'ない';
    result['过去形'] = taForm || (stem + 'た');
    result['过去否定形'] = stem + 'なかった';
    result['ます形'] = stem + 'ます';
    result['ません'] = stem + 'ません';
    result['ました'] = stem + 'ました';
    result['ませんでした'] = stem + 'ませんでした';
    result['て形'] = teForm || (stem + 'て');
    result['命令形'] = stem + 'ろ';
    result['意志形'] = stem + 'よう';
    result['可能形'] = stem + 'られる';
    result['被动形'] = stem + 'られる';
    result['使役形'] = stem + 'させる';
    result['ば形'] = stem + 'れば';

    return result;
  }

  // 3. Group 1 Verbs (五段动词)
  const lastChar = dictionary.slice(-1);
  const stem = dictionary.slice(0, -1);
  const row = HIRAGANA_COLUMNS[lastChar] || { a: 'a', i: 'i', u: lastChar, e: 'e', o: 'o' };

  // Special cases (e.g. 行く)
  const isIku = dictionary === '行く' || dictionary.endsWith('行く');

  result['否定形'] = stem + row.a + 'ない';
  result['过去否定形'] = stem + row.a + 'なかった';
  result['ます形'] = stem + row.i + 'ます';
  result['ません'] = stem + row.i + 'ません';
  result['ました'] = stem + row.i + 'ました';
  result['ませんでした'] = stem + row.i + 'ませんでした';
  result['命令形'] = stem + row.e;
  result['意志形'] = stem + row.o + 'う';
  result['可能形'] = stem + row.e + 'る';
  result['被动形'] = stem + row.a + 'れる';
  result['使役形'] = stem + row.a + 'せる';
  result['ば形'] = stem + row.e + 'ば';

  // For て形 and た形 in Group 1:
  if (teForm) {
    result['て形'] = teForm;
  } else {
    if (isIku) {
      result['て形'] = stem + '行って';
    } else {
      switch (lastChar) {
        case 'す': result['て形'] = stem + 'して'; break;
        case 'く': result['て形'] = stem + 'いて'; break;
        case 'ぐ': result['て形'] = stem + 'いで'; break;
        case 'う':
        case 'つ':
        case 'る': result['て形'] = stem + 'って'; break;
        case 'ぶ':
        case 'む':
        case 'ぬ': result['て形'] = stem + 'んで'; break;
        default: result['て形'] = stem + 'て';
      }
    }
  }

  if (taForm) {
    result['过去形'] = taForm;
  } else {
    if (isIku) {
      result['过去形'] = stem + '行った';
    } else {
      switch (lastChar) {
        case 'す': result['过去形'] = stem + 'した'; break;
        case 'く': result['过去形'] = stem + 'いた'; break;
        case 'ぐ': result['过去形'] = stem + 'いだ'; break;
        case 'う':
        case 'つ':
        case 'る': result['过去形'] = stem + 'った'; break;
        case 'ぶ':
        case 'む':
        case 'ぬ': result['过去形'] = stem + 'んだ'; break;
        default: result['过去形'] = stem + 'た';
      }
    }
  }

  return result;
}

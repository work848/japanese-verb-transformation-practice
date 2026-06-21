export interface Verb {
  id: string;
  kana: string;       // Polite form reading, e.g. きます
  kanji: string;      // Polite form kanji, e.g. 来ます
  group: 1 | 2 | 3;   // Verb group (1, 2, or 3)
  dictionary: string; // Dictionary form, e.g. 来る
  teForm: string;     // Te-form, e.g. 来て
  taForm: string;     // Ta-form, e.g. 来た
  meaning: string;    // Chinese translation
}

export interface Word {
  id: string;
  kana: string;       // Reading, e.g. れんらく
  kanji?: string;     // Kanji, e.g. 連絡 (optional for Katakana imports)
  meaning: string;    // Meaning/Chinese translation
  lesson?: string;    // Lesson category, e.g. "第六课" or custom
}

export interface QuizSession {
  totalCount: number;
  correctCount: number;
  wrongCount: number;
}

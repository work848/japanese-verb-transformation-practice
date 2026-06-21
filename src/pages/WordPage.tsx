import React, { useState, useEffect } from 'react';
import { Word } from '../types';
import { getWords, getLearnedWords, saveLearnedWords, addWordToReview, getReviewWords, removeWordFromReview } from '../services/StorageService';
import { drawRandomWord } from '../utils/RandomUtil';
import AudioButton from '../components/AudioButton';
import { Check, X, RefreshCw, Bookmark, BookmarkCheck, ArrowRight, Eye, Settings2 } from 'lucide-react';

type Mode = 'zh_to_kana' | 'kana_to_zh' | 'kanji_to_kana';

export default function WordPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [learnedWords, setLearnedWords] = useState<Record<string, boolean>>({});
  const [reviewList, setReviewList] = useState<string[]>([]);

  // Filtering options
  const [availableLessons, setAvailableLessons] = useState<string[]>([]);
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [practiceMode, setPracticeMode] = useState<Mode>('zh_to_kana');

  // Active quiz state
  const [appearedIds, setAppearedIds] = useState<Set<string>>(new Set());
  const [currentWord, setCurrentWord] = useState<Word | null>(null);

  // User input
  const [userInput, setUserInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Load state
  useEffect(() => {
    const list = getWords();
    setWords(list);
    setLearnedWords(getLearnedWords());
    setReviewList(getReviewWords());

    // Extract unique lessons
    const lessons = Array.from(new Set(list.map(w => w.lesson).filter(Boolean))) as string[];
    // Sort lessons numerically if possible
    lessons.sort((a, b) => {
      const numA = parseInt(a.replace(/[^0-9]/g, '')) || 0;
      const numB = parseInt(b.replace(/[^0-9]/g, '')) || 0;
      return numA - numB;
    });

    setAvailableLessons(lessons);
    // Select first couple of lessons by default if available, or all
    setSelectedLessons(lessons.slice(0, 3));
  }, []);

  // Sync up new word when list or filters adjust
  useEffect(() => {
    if (words.length > 0) {
      handleNextWord(false);
    }
  }, [words, selectedLessons, practiceMode]);

  const handleNextWord = (clearSession = false) => {
    let sessionSet = appearedIds;
    if (clearSession) {
      sessionSet = new Set();
      setAppearedIds(new Set());
    }

    // Since Mode 3 (Kanji -> Kana) requires a word that HAS a separate Kanji,
    // let's grab candidate list and ensure compatibility if Kanji to Kana is active.
    let eligibleWords = words;
    if (practiceMode === 'kanji_to_kana') {
      eligibleWords = words.filter(w => w.kanji && w.kanji !== w.kana);
    }

    const word = drawRandomWord(eligibleWords, learnedWords, sessionSet, selectedLessons);
    if (word) {
      setCurrentWord(word);
      setUserInput('');
      setIsSubmitted(false);
      setIsCorrect(null);
      setAppearedIds(prev => new Set([...prev, word.id]));
    } else {
      setCurrentWord(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWord) return;

    const trimmedInput = userInput.trim().toLowerCase();
    let correct = false;

    if (practiceMode === 'zh_to_kana') {
      // Expecting Kana (phonetic)
      correct = trimmedInput === currentWord.kana.trim().toLowerCase();
    } else if (practiceMode === 'kana_to_zh') {
      // Expecting meaning. Allow loose matching or matching parts.
      const expected = currentWord.meaning.trim().toLowerCase();
      // Simple substring checks look comfortable since translations are long description phrases
      correct = expected.includes(trimmedInput) || trimmedInput.includes(expected);
    } else {
      // Kanji to Kana
      correct = trimmedInput === currentWord.kana.trim().toLowerCase();
    }

    setIsCorrect(correct);
    setIsSubmitted(true);

    if (!correct) {
      // Add to review deck automatically on mistake
      addWordToReview(currentWord.id);
      setReviewList(getReviewWords());
    }
  };

  const handleShowAnswer = () => {
    if (!currentWord) return;
    
    let answerText = '';
    if (practiceMode === 'zh_to_kana') {
      answerText = currentWord.kana;
    } else if (practiceMode === 'kana_to_zh') {
      answerText = currentWord.meaning;
    } else {
      answerText = currentWord.kana;
    }

    setUserInput(answerText);
    setIsSubmitted(true);
    setIsCorrect(true);
    // Explicit study action: add to review list
    addWordToReview(currentWord.id);
    setReviewList(getReviewWords());
  };

  const handleToggleLesson = (lesson: string) => {
    setSelectedLessons(prev => {
      if (prev.includes(lesson)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter(l => l !== lesson);
      } else {
        return [...prev, lesson];
      }
    });
  };

  const handleToggleLearned = () => {
    if (!currentWord) return;
    const isL = !!learnedWords[currentWord.id];
    const newMap = { ...learnedWords };
    if (isL) {
      delete newMap[currentWord.id];
    } else {
      newMap[currentWord.id] = true;
      // Remove from review
      removeWordFromReview(currentWord.id);
      setReviewList(getReviewWords());
    }
    setLearnedWords(newMap);
    saveLearnedWords(newMap);
    handleNextWord(false);
  };

  const handleToggleReview = () => {
    if (!currentWord) return;
    const inRev = reviewList.includes(currentWord.id);
    if (inRev) {
      removeWordFromReview(currentWord.id);
    } else {
      addWordToReview(currentWord.id);
    }
    setReviewList(getReviewWords());
  };

  const inReview = currentWord ? reviewList.includes(currentWord.id) : false;

  // Render question text
  const renderQuestion = () => {
    if (!currentWord) return null;
    if (practiceMode === 'zh_to_kana') {
      return (
        <div className="space-y-4">
          <p className="text-sm font-semibold tracking-wider text-gray-400 uppercase">根据释义写出平假名</p>
          <div className="text-3xl font-extrabold text-indigo-900 tracking-tight leading-normal">
            {currentWord.meaning}
          </div>
          {currentWord.kanji && currentWord.kanji !== currentWord.meaning && (
            <p className="text-sm text-gray-400 font-mono">（汉字：{currentWord.kanji}）</p>
          )}
        </div>
      );
    } else if (practiceMode === 'kana_to_zh') {
      return (
        <div className="space-y-4">
          <p className="text-sm font-semibold tracking-wider text-gray-400 uppercase">根据读音读写中文释义</p>
          <div className="text-4xl font-extrabold text-gray-900 tracking-tight font-serif leading-none">
            {currentWord.kana}
          </div>
        </div>
      );
    } else {
      return (
        <div className="space-y-4">
          <p className="text-sm font-semibold tracking-wider text-gray-400 uppercase">看汉字拼写平假名</p>
          <div className="text-4xl font-extrabold text-emerald-950 tracking-tight leading-none">
            {currentWord.kanji}
          </div>
          <p className="text-sm text-gray-400 font-medium">（释义：{currentWord.meaning}）</p>
        </div>
      );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="word_dictation_module">
      {/* Settings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Practice Mode Toggle Panel */}
        <div className="lg:col-span-1 bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-800 text-xs uppercase tracking-widest flex items-center gap-1.5">
            <Settings2 className="h-4 w-4 text-slate-400" />
            默写形态配置 / Config
          </h3>

          <div className="space-y-2.5">
            <button
              onClick={() => setPracticeMode('zh_to_kana')}
              className={`w-full text-left p-3.5 rounded-lg text-xs font-semibold transition-all border flex flex-col gap-1.5 cursor-pointer ${
                practiceMode === 'zh_to_kana'
                  ? 'border-indigo-200 bg-indigo-50/50 text-indigo-700'
                  : 'border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>模式一：根据中文写假名</span>
              <span className="text-[10px] text-slate-400 font-normal">提供释义，默写其对应平假名。</span>
            </button>

            <button
              onClick={() => setPracticeMode('kana_to_zh')}
              className={`w-full text-left p-3.5 rounded-lg text-xs font-semibold transition-all border flex flex-col gap-1.5 cursor-pointer ${
                practiceMode === 'kana_to_zh'
                  ? 'border-indigo-200 bg-indigo-50/50 text-indigo-700'
                  : 'border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>模式二：根据假名填中文</span>
              <span className="text-[10px] text-slate-400 font-normal">提供平假名读音，写出单词释义。</span>
            </button>

            <button
              onClick={() => setPracticeMode('kanji_to_kana')}
              className={`w-full text-left p-3.5 rounded-lg text-xs font-semibold transition-all border flex flex-col gap-1.5 cursor-pointer ${
                practiceMode === 'kanji_to_kana'
                  ? 'border-indigo-200 bg-indigo-50/50 text-indigo-700 font-semibold'
                  : 'border-slate-200/70 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>模式三：根据日语汉字拼假名</span>
              <span className="text-[10px] text-slate-400 font-normal">提供复杂的汉字形态，默写读音平假名。</span>
            </button>
          </div>
        </div>

        {/* Dynamic Interactive Card Board */}
        <div className="lg:col-span-3 space-y-6">
          {/* Card container */}
          {currentWord ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-8">
              {/* Question visualizer */}
              <div className="pb-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="space-y-2">{renderQuestion()}</div>
                <div className="flex sm:flex-col items-end gap-1 px-1">
                  <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                    第 {appearedIds.size} 词
                  </span>
                  {currentWord.lesson && (
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-sm mt-1">
                      {currentWord.lesson}
                    </span>
                  )}
                </div>
              </div>

              {/* Form Input Dictation */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 px-1">
                    提交拼默写内容
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="word_input"
                      value={userInput}
                      disabled={isSubmitted && isCorrect === true}
                      onChange={e => setUserInput(e.target.value)}
                      placeholder={
                        practiceMode === 'kana_to_zh'
                          ? '输入合理的中文意思...'
                          : '请输入纯平假名/片假名形式拼写 （日语输入法）'
                      }
                      className={`w-full p-3.5 border rounded-xl font-medium focus:outline-hidden transition-all text-base ${
                        isSubmitted
                          ? isCorrect
                            ? 'bg-emerald-50/50 border-emerald-300 text-emerald-900 font-bold focus:ring-0'
                            : 'bg-red-50/50 border-red-300 text-red-900'
                          : 'bg-gray-50/50 border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* Submit checking feedbacks */}
                {isSubmitted && (
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-150 space-y-1.5 animate-fade-in font-medium">
                    <div className="flex items-center gap-2">
                      {isCorrect ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1 text-sm">
                          <Check className="h-4.5 w-4.5" />
                          默写核对正确！
                        </span>
                      ) : (
                        <span className="text-red-600 font-bold flex items-center gap-1 text-sm border-r pr-3 border-gray-200">
                          <X className="h-4.5 w-4.5" />
                          拼写核对有误
                        </span>
                      )}
                    </div>
                    
                    <div className="text-xs text-gray-500 space-y-1 pt-1.5 font-mono">
                      <p>【平假名】: <span className="font-bold text-gray-900 text-sm">{currentWord.kana}</span></p>
                      {currentWord.kanji && <p>【日汉字】: <span className="font-bold text-emerald-800 text-sm">{currentWord.kanji}</span></p>}
                      <p>【释义属性】: <span className="font-bold text-indigo-900 text-sm">{currentWord.meaning}</span></p>
                    </div>
                  </div>
                )}

                {/* Operations */}
                <div className="flex flex-wrap sm:flex-nowrap gap-3 pt-4">
                  <div className="flex gap-2 w-full sm:w-auto">
                    <AudioButton text={currentWord.kana} className="w-12 h-12" />
                    <button
                      type="button"
                      onClick={handleToggleReview}
                      className={`p-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95 text-xs ${
                        inReview
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-600 font-extrabold'
                          : 'border-gray-250 bg-white hover:bg-gray-50 text-gray-600'
                      }`}
                    >
                      {inReview ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
                    </button>
                    
                    <button
                      type="button"
                      onClick={handleToggleLearned}
                      className="px-4 border border-emerald-150 bg-emerald-50/50 hover:bg-emerald-100/50 text-emerald-700 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1"
                      title="排除此单词"
                    >
                      已熟练
                    </button>
                  </div>

                  <div className="flex gap-2 w-full sm:flex-1">
                    <button
                      type="button"
                      id="show_ans_word_btn"
                      onClick={handleShowAnswer}
                      className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-sm font-semibold transition-all active:scale-95"
                    >
                      显示正确答案
                    </button>
                    
                    <button
                      type="submit"
                      id="submit_word_btn"
                      disabled={isSubmitted && isCorrect === true}
                      className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 transform font-semibold text-white rounded-xl text-sm transition-all active:scale-95 shadow-xs"
                    >
                      核对检验
                    </button>

                    <button
                      type="button"
                      id="next_word_btn"
                      onClick={() => handleNextWord(false)}
                      className="px-5 py-3 bg-gray-900 hover:bg-black text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 shadow-sm"
                    >
                      下一词
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white p-12 text-center rounded-2xl border border-gray-100 shadow-xs space-y-4">
              <p className="text-gray-500 font-medium">当前课时下的全部汉字/单词已在本轮练习或掌握完毕！</p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => handleNextWord(true)}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-xs font-bold transition-all active:scale-95 flex items-center gap-1 shadow-sm"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  重新启动该范围练习
                </button>
              </div>
            </div>
          )}

          {/* Quick Lesson Select Slider */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-3">
            <div className="flex justify-between items-center px-1">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">选择课时范围 ({selectedLessons.length}/{availableLessons.length})</h4>
              <button
                onClick={() => setSelectedLessons(selectedLessons.length === availableLessons.length ? [] : [...availableLessons])}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                {selectedLessons.length === availableLessons.length ? '取消全选' : '全选所有章节'}
              </button>
            </div>
            
            <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto p-1 bg-gray-50 rounded-xl border border-gray-100">
              {availableLessons.map(lesson => {
                const isSelected = selectedLessons.includes(lesson);
                return (
                  <button
                    key={lesson}
                    onClick={() => handleToggleLesson(lesson)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-100 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-gray-600 hover:text-gray-800 border border-gray-150'
                    }`}
                  >
                    {lesson}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

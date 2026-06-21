import React, { useState, useEffect } from 'react';
import { Verb, Word } from '../types';
import { 
  getVerbs, getWords, getReviewVerbs, getReviewWords, 
  removeVerbFromReview, removeWordFromReview, saveReviewVerbs, saveReviewWords
} from '../services/StorageService';
import { conjugateVerb, getDictionaryKana } from '../utils/VerbTransformer';
import AudioButton from '../components/AudioButton';
import { Check, X, ArrowRight, Eye, Trash2, Award, BookOpen, Sparkles } from 'lucide-react';

const VERB_REQUIRED_FORMS = [
  { key: 'ます形', placeholder: 'ます形' },
  { key: 'て形', placeholder: 'て形' },
  { key: '过去形', placeholder: 'た形 / 过去形' },
  { key: '否定形', placeholder: '否定形' }
];

export default function ReviewPage() {
  const [activeTab, setActiveTab] = useState<'verbs' | 'words'>('verbs');

  // Loaded full database
  const [allVerbs, setAllVerbs] = useState<Verb[]>([]);
  const [allWords, setAllWords] = useState<Word[]>([]);

  // Current review lists
  const [reviewVerbIds, setReviewVerbIds] = useState<string[]>([]);
  const [reviewWordIds, setReviewWordIds] = useState<string[]>([]);

  // Derived current pool items
  const [reviewVerbs, setReviewVerbs] = useState<Verb[]>([]);
  const [reviewWords, setReviewWords] = useState<Word[]>([]);

  // Selected study indexes
  const [currentVerbIndex, setCurrentVerbIndex] = useState(0);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);

  // practice checking state (Verbs)
  const [verbAnswers, setVerbAnswers] = useState<Record<string, string>>({});
  const [verbSubmitted, setVerbSubmitted] = useState(false);
  const [verbValidation, setVerbValidation] = useState<Record<string, boolean>>({});

  // practice checking state (Words)
  const [wordAnswer, setWordAnswer] = useState('');
  const [wordSubmitted, setWordSubmitted] = useState(false);
  const [wordCorrect, setWordCorrect] = useState<boolean | null>(null);

  useEffect(() => {
    setAllVerbs(getVerbs());
    setAllWords(getWords());
    
    setReviewVerbIds(getReviewVerbs());
    setReviewWordIds(getReviewWords());
  }, []);

  // Compute matched items
  useEffect(() => {
    const matchedVerbs = allVerbs.filter(v => reviewVerbIds.includes(v.id));
    setReviewVerbs(matchedVerbs);
    setCurrentVerbIndex(0);
    resetVerbQuiz();
  }, [allVerbs, reviewVerbIds]);

  useEffect(() => {
    const matchedWords = allWords.filter(w => reviewWordIds.includes(w.id));
    setReviewWords(matchedWords);
    setCurrentWordIndex(0);
    resetWordQuiz();
  }, [allWords, reviewWordIds]);

  const resetVerbQuiz = () => {
    setVerbAnswers({});
    setVerbSubmitted(false);
    setVerbValidation({});
  };

  const resetWordQuiz = () => {
    setWordAnswer('');
    setWordSubmitted(false);
    setWordCorrect(null);
  };

  const handleNextVerb = () => {
    if (reviewVerbs.length === 0) return;
    setCurrentVerbIndex(prev => {
      const next = (prev + 1) % reviewVerbs.length;
      resetVerbQuiz();
      return next;
    });
  };

  const handleNextWord = () => {
    if (reviewWords.length === 0) return;
    setCurrentWordIndex(prev => {
      const next = (prev + 1) % reviewWords.length;
      resetWordQuiz();
      return next;
    });
  };

  const handleRemoveVerb = (id: string) => {
    removeVerbFromReview(id);
    const updatedIds = getReviewVerbs();
    setReviewVerbIds(updatedIds);
    alert('已将该词从复习库移除（掌握度+1）！');
  };

  const handleRemoveWord = (id: string) => {
    removeWordFromReview(id);
    const updatedIds = getReviewWords();
    setReviewWordIds(updatedIds);
    alert('已将该词从复习库移除（掌握度+1）！');
  };

  const handleVerbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const curr = reviewVerbs[currentVerbIndex];
    if (!curr) return;

    const correctMap = conjugateVerb(curr);
    const validationMap: Record<string, boolean> = {};

    VERB_REQUIRED_FORMS.forEach(form => {
      const userInput = (verbAnswers[form.key] || '').trim();
      const expected = (correctMap[form.key] || '').trim();
      validationMap[form.key] = userInput === expected;
    });

    setVerbValidation(validationMap);
    setVerbSubmitted(true);
  };

  const handleWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const curr = reviewWords[currentWordIndex];
    if (!curr) return;

    const correct = wordAnswer.trim().toLowerCase() === curr.kana.trim().toLowerCase();
    setWordCorrect(correct);
    setWordSubmitted(true);
  };

  const handleShowVerbAnswers = () => {
    const curr = reviewVerbs[currentVerbIndex];
    if (!curr) return;
    const correctMap = conjugateVerb(curr);
    setVerbAnswers(correctMap);
    setVerbSubmitted(true);
    const valid: Record<string, boolean> = {};
    VERB_REQUIRED_FORMS.forEach(f => {
      valid[f.key] = true;
    });
    setVerbValidation(valid);
  };

  const handleShowWordAnswer = () => {
    const curr = reviewWords[currentWordIndex];
    if (!curr) return;
    setWordAnswer(curr.kana);
    setWordSubmitted(true);
    setWordCorrect(true);
  };

  const activeVerb = reviewVerbs[currentVerbIndex];
  const activeWord = reviewWords[currentWordIndex];

  return (
    <div className="space-y-6 animate-fade-in" id="review_notebook_module">
      
      {/* Tab Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <span>错题复习本</span>
            <span className="text-xs text-gray-400 font-normal">巩固记忆</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">自动归档在默写或变形挑战中答错的任务。完全掌握后可从本错题集内手动移除。</p>
        </div>

        <div className="flex border border-gray-200 p-1 rounded-xl bg-gray-50/50">
          <button
            onClick={() => setActiveTab('verbs')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'verbs' ? 'bg-indigo-600 text-white shadow-xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            动词错题词库复习 ({reviewVerbs.length})
          </button>
          <button
            onClick={() => setActiveTab('words')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'words' ? 'bg-indigo-600 text-white shadow-xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            普通单词复习 (({reviewWords.length}))
          </button>
        </div>
      </div>

      {activeTab === 'verbs' ? (
        reviewVerbs.length > 0 && activeVerb ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Verb Card Meta */}
            <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6 sticky top-6">
              <div className="text-center space-y-3 relative pb-6 border-b border-gray-100">
                <span className="absolute top-0 right-0 px-2.5 py-0.5 rounded-sm bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                  第 {currentVerbIndex + 1}/{reviewVerbs.length} 词
                </span>

                <h3 className="text-3xl font-extrabold text-gray-950">{activeVerb.dictionary}</h3>
                <p className="text-base text-gray-400 font-medium font-serif">{getDictionaryKana(activeVerb)}</p>

                <div className="flex items-center justify-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1 rounded-md max-w-max mx-auto font-medium">
                  {activeVerb.group}类动词
                </div>

                <div className="text-sm font-bold text-gray-700 mt-2">
                  【释义】: {activeVerb.meaning}
                </div>
                <div className="text-xs text-gray-400 mt-1 font-mono">
                  ます形: {activeVerb.kanji} ({activeVerb.kana})
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <AudioButton text={activeVerb.dictionary} className="w-12 h-12" />
                <button
                  onClick={() => handleRemoveVerb(activeVerb.id)}
                  className="flex-1 py-3 border border-red-200 text-red-600 bg-red-50/50 hover:bg-red-50 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 duration-100"
                >
                  <Trash2 className="h-4 w-4" />
                  已掌握，移出错题
                </button>
              </div>
            </div>

            {/* Verb Practicing inputs (Focused on 4 core forms for compact review) */}
            <div className="lg:col-span-2">
              <form onSubmit={handleVerbSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 pb-4">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  错题核心变形自测（提纲）
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {VERB_REQUIRED_FORMS.map(form => {
                    const expected = conjugateVerb(activeVerb)[form.key] || '';
                    const val = verbValidation[form.key];
                    const userInput = verbAnswers[form.key] || '';

                    return (
                      <div key={form.key} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <label className="font-bold text-gray-600">{form.key}</label>
                          {verbSubmitted && (
                            val ? (
                              <span className="text-emerald-600 font-bold">正确</span>
                            ) : (
                              <span className="text-red-600 font-bold">错误</span>
                            )
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={userInput}
                            disabled={verbSubmitted && val}
                            onChange={e => setVerbAnswers(prev => ({ ...prev, [form.key]: e.target.value }))}
                            placeholder={form.placeholder}
                            className={`flex-1 p-2.5 border rounded-lg text-sm font-medium focus:outline-hidden transition-all ${
                              verbSubmitted
                                ? val
                                  ? 'bg-emerald-50/50 border-emerald-300 text-emerald-950 font-bold'
                                  : 'bg-red-50/30 border-red-200 text-red-950'
                                : 'bg-gray-50/50 border-gray-250 focus:border-indigo-500 focus:bg-white'
                            }`}
                          />
                          <AudioButton text={expected} className="w-9 h-9 flex-shrink-0" />
                        </div>
                        {verbSubmitted && !val && (
                          <div className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md mt-1 font-mono font-bold">
                            正确: {expected}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2.5 pt-4">
                  <button
                    type="button"
                    onClick={handleShowVerbAnswers}
                    className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-sm font-semibold transition-all active:scale-95 flex items-center justify-center gap-1"
                  >
                    <Eye className="h-4 w-4" />
                    参考答案
                  </button>

                  <button
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 font-semibold text-white rounded-xl text-sm transition-all active:scale-95 flex items-center justify-center gap-1 shadow-sm shadow-indigo-100"
                  >
                    核检查
                  </button>

                  <button
                    type="button"
                    onClick={handleNextVerb}
                    className="px-5 py-3 bg-gray-950 hover:bg-black text-white rounded-xl text-sm font-semibold transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    下一词
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-xs text-center max-w-md mx-auto space-y-4">
            <div className="inline-flex p-4 rounded-full bg-emerald-50 text-emerald-600">
              <Award className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-lg">动词错题本已全部清空！</h3>
              <p className="text-sm text-gray-400">太棒啦！你在词汇默写与错题变形中展现了绝对的精湛，当前没有待复习的动词！</p>
            </div>
          </div>
        )
      ) : (
        reviewWords.length > 0 && activeWord ? (
          <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-100 shadow-sm p-8 space-y-6">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase">
                普通单词默写复习
              </span>
              <span className="text-xs font-semibold text-gray-400">
                卡片 {currentWordIndex + 1}/{reviewWords.length}
              </span>
            </div>

            {/* Word details */}
            <div className="text-center p-6 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">请默写读音 (平假名)</p>
              <h3 className="text-3xl font-extrabold text-gray-900">
                {activeWord.kanji || activeWord.meaning}
              </h3>
              {activeWord.kanji && (
                <p className="text-sm text-indigo-900 font-bold">释义：{activeWord.meaning}</p>
              )}
            </div>

            {/* Quick Answer input form */}
            <form onSubmit={handleWordSubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={wordAnswer}
                  disabled={wordSubmitted && wordCorrect === true}
                  onChange={e => setWordAnswer(e.target.value)}
                  placeholder="请输入读音假名（日语输入法）..."
                  className={`w-full p-3 border rounded-xl font-medium text-base text-center transition-all focus:outline-hidden ${
                    wordSubmitted
                      ? wordCorrect
                        ? 'bg-emerald-50/50 border-emerald-300 text-emerald-950 font-bold'
                        : 'bg-red-50/30 border-red-200 text-red-950 font-medium'
                      : 'bg-white border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                  }`}
                />
              </div>

              {wordSubmitted && (
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-150 space-y-1.5 animate-fade-in font-mono text-xs">
                  <div className="flex items-center gap-1.5">
                    {wordCorrect ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">正确</span>
                    ) : (
                      <span className="text-red-700 font-bold flex items-center gap-1">拼法有偏差</span>
                    )}
                  </div>
                  <p>【正确读法假名（平假名/片假名）】: <span className="font-bold text-gray-900 text-sm">{activeWord.kana}</span></p>
                  <p>【完整释义】: <span className="font-bold text-indigo-950 text-sm">{activeWord.meaning}</span></p>
                </div>
              )}

              {/* Utility operations */}
              <div className="flex flex-wrap sm:flex-nowrap gap-2.5 justify-center pt-2">
                <div className="flex gap-2 w-full sm:w-auto">
                  <AudioButton text={activeWord.kana} className="w-12 h-12" />
                  <button
                    type="button"
                    onClick={() => handleRemoveWord(activeWord.id)}
                    className="p-3 border border-red-200 text-red-600 hover:bg-neutral-50 rounded-xl font-bold flex items-center gap-1"
                    title="移出复习本"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex gap-2 w-full sm:flex-1">
                  <button
                    type="button"
                    onClick={handleShowWordAnswer}
                    className="flex-1 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl text-xs font-bold transition-all active:scale-95"
                  >
                    参考答案
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm"
                  >
                    核打核对
                  </button>
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="px-5 py-3 bg-gray-950 hover:bg-black text-white rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1 shadow-sm"
                  >
                    下一词
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-xs text-center max-w-md mx-auto space-y-4">
            <div className="inline-flex p-4 rounded-full bg-emerald-50 text-emerald-600">
              <Award className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-lg">普通单词错题本已全部清空！</h3>
              <p className="text-sm text-gray-400">做得太精湛了！你已经纠正掌握了之前全部出错记混的单词，当前空空如也！继续保持！</p>
            </div>
          </div>
        )
      )}
    </div>
  );
}

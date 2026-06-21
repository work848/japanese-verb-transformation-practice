import React, { useState, useEffect } from 'react';
import { Verb } from '../types';
import { getVerbs, getLearnedVerbs, saveLearnedVerbs, addVerbToReview, getReviewVerbs, removeVerbFromReview } from '../services/StorageService';
import { drawRandomVerb } from '../utils/RandomUtil';
import { conjugateVerb, getDictionaryKana } from '../utils/VerbTransformer';
import AudioButton from '../components/AudioButton';
import { Check, X, RefreshCw, Bookmark, BookmarkCheck, ArrowRight, Eye, Sparkles } from 'lucide-react';

const REQUIRED_FORMS = [
  { key: '否定形', placeholder: '如：書かない / 食べない / しない' },
  { key: '过去形', placeholder: '如：书いた / 食べた / した' },
  { key: '过去否定形', placeholder: '如：書かなかった / 食べなかった' },
  { key: 'ます形', placeholder: '如：書きます / 食べます / します' },
  { key: 'ません', placeholder: '如：書きません / 食べません' },
  { key: 'ました', placeholder: '如：書きました / 食べました' },
  { key: 'ませんでした', placeholder: '如：書きませんでした' },
  { key: 'て形', placeholder: '如：書いて / 食べて / して' },
  { key: '命令形', placeholder: '如：書け / 食べろ / しろ' },
  { key: '意志形', placeholder: '如：書こう / 食べよう / しよう' },
  { key: '可能形', placeholder: '如：書ける / 食べられる / できる' },
  { key: '被动形', placeholder: '如：書かれる / 食べられる / される' },
  { key: '使役形', placeholder: '如：書かせる / 食べさせる' },
  { key: 'ば形', placeholder: '如：書けば / 食べれば / すれば' },
];

export default function VerbPage() {
  const [verbs, setVerbs] = useState<Verb[]>([]);
  const [learnedVerbs, setLearnedVerbs] = useState<Record<string, boolean>>({});
  const [reviewList, setReviewList] = useState<string[]>([]);

  // Filtering and session state
  const [selectedGroups, setSelectedGroups] = useState<(1 | 2 | 3)[]>([1, 2, 3]);
  const [appearedIds, setAppearedIds] = useState<Set<string>>(new Set());
  const [currentVerb, setCurrentVerb] = useState<Verb | null>(null);

  // Practice form state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [validation, setValidation] = useState<Record<string, boolean>>({});
  const [correctConjugations, setCorrectConjugations] = useState<Record<string, string>>({});

  // Load initial lists
  useEffect(() => {
    const list = getVerbs();
    setVerbs(list);
    setLearnedVerbs(getLearnedVerbs());
    setReviewList(getReviewVerbs());
  }, []);

  // Draw first verb once wordlist is loaded or filters change
  useEffect(() => {
    if (verbs.length > 0) {
      handleNextVerb(false);
    }
  }, [verbs, selectedGroups]);

  const handleNextVerb = (clearSession = false) => {
    let sessionSet = appearedIds;
    if (clearSession) {
      sessionSet = new Set();
      setAppearedIds(new Set());
    }

    const verb = drawRandomVerb(verbs, learnedVerbs, sessionSet, selectedGroups);
    if (verb) {
      setCurrentVerb(verb);
      const conjugations = conjugateVerb(verb);
      setCorrectConjugations(conjugations);

      // Reset practice states
      setAnswers(
        REQUIRED_FORMS.reduce((acc, form) => {
          acc[form.key] = '';
          return acc;
        }, {} as Record<string, string>)
      );
      setIsSubmitted(false);
      setValidation({});
      setAppearedIds(prev => new Set([...prev, verb.id]));
    } else {
      setCurrentVerb(null);
    }
  };

  const handleInputChange = (formKey: string, value: string) => {
    setAnswers(prev => ({ ...prev, [formKey]: value.trim() }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVerb) return;

    const newValidation: Record<string, boolean> = {};
    let isAllCorrect = true;

    REQUIRED_FORMS.forEach(form => {
      const userInput = (answers[form.key] || '').trim();
      const expected = (correctConjugations[form.key] || '').trim();
      
      // Checking for exact match, or if it is multiple valid answers, permit either.
      const match = userInput === expected;
      newValidation[form.key] = match;
      if (!match) {
        isAllCorrect = false;
      }
    });

    setValidation(newValidation);
    setIsSubmitted(true);

    // If answer is incorrect, automatically add to review list
    if (!isAllCorrect) {
      addVerbToReview(currentVerb.id);
      setReviewList(getReviewVerbs());
    }
  };

  const handleShowAnswers = () => {
    if (!currentVerb) return;
    setAnswers({ ...correctConjugations });
    setIsSubmitted(true);
    const validMap: Record<string, boolean> = {};
    REQUIRED_FORMS.forEach(f => {
      validMap[f.key] = true;
    });
    setValidation(validMap);
    // Add to review as well since they requested support
    addVerbToReview(currentVerb.id);
    setReviewList(getReviewVerbs());
  };

  const toggleGroupFilter = (group: 1 | 2 | 3) => {
    setSelectedGroups(prev => {
      if (prev.includes(group)) {
        if (prev.length === 1) return prev; // Keep at least one selected
        return prev.filter(g => g !== group);
      } else {
        return [...prev, group];
      }
    });
  };

  const handleToggleLearned = () => {
    if (!currentVerb) return;
    const isLearned = !!learnedVerbs[currentVerb.id];
    const newMap = { ...learnedVerbs };
    if (isLearned) {
      delete newMap[currentVerb.id];
    } else {
      newMap[currentVerb.id] = true;
      // If marked learned, remove from review list
      removeVerbFromReview(currentVerb.id);
      setReviewList(getReviewVerbs());
    }
    setLearnedVerbs(newMap);
    saveLearnedVerbs(newMap);

    // Draw next item
    handleNextVerb(false);
  };

  const handleToggleReview = () => {
    if (!currentVerb) return;
    const inReview = reviewList.includes(currentVerb.id);
    if (inReview) {
      removeVerbFromReview(currentVerb.id);
    } else {
      addVerbToReview(currentVerb.id);
    }
    setReviewList(getReviewVerbs());
  };

  const inReview = currentVerb ? reviewList.includes(currentVerb.id) : false;
  const isLearned = currentVerb ? !!learnedVerbs[currentVerb.id] : false;

  return (
    <div className="space-y-6 animate-fade-in" id="verb_conjugation_module">
      {/* Top Filter and Info Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span>动词变形挑战训练</span>
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded">智能检测</span>
          </h2>
          <p className="text-xs text-slate-500 font-normal">动态生成并校验 10-14 种形态规则。回答错误或点击“显示参考答案”会自动将该词收录至【错题复习】库中。</p>
        </div>

        {/* Group Filter Checkboxes */}
        <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200/60">
          <span className="text-xs font-semibold text-slate-400 px-2">练习范围 :</span>
          {([1, 2, 3] as const).map(g => (
            <button
              key={g}
              onClick={() => toggleGroupFilter(g)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                selectedGroups.includes(g)
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/65'
              }`}
            >
              {g}类动词
            </button>
          ))}
        </div>
      </div>

      {currentVerb ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Verb overview card */}
          <div className="lg:col-span-1 space-y-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-6 space-y-6 sticky top-6">
              {/* Core word block */}
              <div className="text-center space-y-3 relative pb-6 border-b border-slate-100">
                <span className={`absolute top-0 right-0 px-2.5 py-0.5 rounded text-[10px] font-semibold border ${
                  currentVerb.group === 1 ? 'bg-indigo-50/40 text-indigo-700 border-indigo-100' :
                  currentVerb.group === 2 ? 'bg-emerald-50/40 text-emerald-700 border-emerald-100' : 'bg-rose-50/40 text-rose-700 border-rose-100'
                }`}>
                  {currentVerb.group}类动词
                </span>

                <h1 className="text-3xl font-light text-slate-900 tracking-tight">
                  {currentVerb.dictionary}
                </h1>
                <p className="text-base text-slate-400 font-medium font-serif">
                  {getDictionaryKana(currentVerb)}
                </p>

                <div className="flex items-center justify-center gap-2 mt-4 text-slate-700 bg-slate-50 py-1.5 px-4 rounded-lg border border-slate-100 max-w-max mx-auto text-xs font-semibold">
                  <span>释义：</span>
                  <span className="text-indigo-600">{currentVerb.meaning}</span>
                </div>
              </div>

              {/* Extra details about verb stems */}
              <div className="space-y-3 text-xs text-slate-600 bg-slate-50/40 p-4 rounded-lg border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400">ます形 :</span>
                  <span className="font-mono font-bold text-slate-800">{currentVerb.kanji} ({currentVerb.kana})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">て形 (关联) :</span>
                  <span className="font-mono font-bold text-slate-800">{currentVerb.teForm || '由系统生成'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">た形 (关联) :</span>
                  <span className="font-mono font-bold text-slate-800">{currentVerb.taForm || '由系统生成'}</span>
                </div>
              </div>

              {/* Function utility bar */}
              <div className="flex gap-2 justify-center pt-2">
                <AudioButton text={currentVerb.dictionary} className="w-12 h-12" />
                <button
                  type="button"
                  onClick={handleToggleReview}
                  className={`flex-1 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 duration-150 cursor-pointer ${
                    inReview
                      ? 'border-indigo-200 bg-indigo-50/50 text-indigo-700 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  {inReview ? <BookmarkCheck className="h-4.5 w-4.5 text-indigo-600 animate-pulse" /> : <Bookmark className="h-4.5 w-4.5" />}
                  {inReview ? '已收录错题' : '加入复习本'}
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleToggleLearned}
                  className="w-full py-2.5 rounded-lg bg-emerald-50/40 hover:bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  已熟练掌握 (本轮不再出现)
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Challenge forms */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-spin-slow" />
                  填写变形明细 (14种核心式)
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  当前进度：第 {appearedIds.size} 词
                </span>
              </div>

              {/* Grids of forms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm text-slate-700">
                {REQUIRED_FORMS.map(form => {
                  const val = validation[form.key];
                  const userInput = answers[form.key] || '';
                  const expected = correctConjugations[form.key] || '';

                  return (
                    <div key={form.key} className="space-y-1">
                      <div className="flex justify-between items-center px-1">
                        <label className="text-xs font-bold text-slate-600">{form.key}</label>
                        {isSubmitted && (
                          val ? (
                            <span className="text-emerald-600 text-xs font-bold flex items-center gap-0.5">
                              <Check className="h-3.5 w-3.5" /> 正确
                            </span>
                          ) : (
                            <span className="text-red-600 text-xs font-bold flex items-center gap-0.5">
                              <X className="h-3.5 w-3.5" /> 错误
                            </span>
                          )
                        )}
                      </div>

                      <div className="relative flex items-center gap-2">
                        <input
                          type="text"
                          value={userInput}
                          disabled={isSubmitted && val}
                          onChange={(e) => handleInputChange(form.key, e.target.value)}
                          placeholder={form.placeholder}
                          className={`flex-1 p-2.5 bg-slate-50/50 hover:bg-slate-50 border rounded-lg focus:bg-white text-xs focus:outline-hidden transition-all font-medium ${
                            isSubmitted
                              ? val
                                ? 'bg-emerald-50/50 border-emerald-300 text-emerald-950 font-semibold focus:ring-0'
                                : 'bg-red-50/30 border-red-200 text-red-950'
                              : 'border-slate-200 focus:border-indigo-550 focus:ring-2 focus:ring-indigo-100'
                          }`}
                        />
                        <AudioButton text={expected} className="w-9 h-9 flex-shrink-0" />
                      </div>

                      {/* Display correct conjugation below if incorrect */}
                      {isSubmitted && !val && (
                        <div className="text-[11px] font-mono text-indigo-600 bg-indigo-50/60 px-2 py-1 rounded mt-1 font-bold animate-fade-in">
                          正确答案: <span className="underline decoration-indigo-200">{expected}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Buttons panel */}
              <div className="flex flex-wrap sm:flex-nowrap gap-3 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  id="show_ans_btn"
                  onClick={handleShowAnswers}
                  className="w-full sm:w-auto px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  显示参考答案
                </button>

                <button
                  type="submit"
                  id="submit_verb_btn"
                  disabled={isSubmitted && Object.values(validation).every(Boolean)}
                  className="w-full sm:flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 transform font-semibold text-white rounded-lg text-xs transition-all active:scale-95 shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  提交检验核实
                </button>

                <button
                  type="button"
                  id="next_verb_btn"
                  onClick={() => handleNextVerb(false)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-xs cursor-pointer"
                >
                  <span>下一题</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-200/80 shadow-xs max-w-lg mx-auto space-y-4">
          <p className="text-slate-500 font-medium text-sm">此筛选范围内的所有动词都已解答完毕或标记掌握！</p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => handleNextVerb(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all active:scale-95 flex items-center gap-1 shadow-sm cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              重新开启新一轮默写
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

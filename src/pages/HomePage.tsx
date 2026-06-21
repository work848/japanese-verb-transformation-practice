import { useState, useEffect } from 'react';
import { 
  getVerbs, getWords, getLearnedVerbs, getLearnedWords, 
  getReviewVerbs, getReviewWords 
} from '../services/StorageService';
import { 
  BookOpen, Layers, Bookmark, Database, Sparkles, CheckCircle, Flame, ArrowRight
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (tab: 'home' | 'verbs' | 'words' | 'review' | 'data') => void;
  triggerRefresh: number;
}

export default function HomePage({ onNavigate, triggerRefresh }: HomePageProps) {
  const [stats, setStats] = useState({
    totalVerbs: 0,
    totalWords: 0,
    learnedVerbs: 0,
    learnedWords: 0,
    reviewVerbs: 0,
    reviewWords: 0,
  });

  const [greeting, setGreeting] = useState({ ja: 'こんにちは！', zh: '你好！' });

  useEffect(() => {
    // Collect active metrics
    const verbs = getVerbs();
    const words = getWords();
    const lVerbs = Object.keys(getLearnedVerbs()).length;
    const lWords = Object.keys(getLearnedWords()).length;
    const rVerbs = getReviewVerbs().length;
    const rWords = getReviewWords().length;

    setStats({
      totalVerbs: verbs.length,
      totalWords: words.length,
      learnedVerbs: lVerbs,
      learnedWords: lWords,
      reviewVerbs: rVerbs,
      reviewWords: rWords,
    });

    // Form greeting based on system hour
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) {
      setGreeting({ ja: 'おはようございます！', zh: '早上好，今天也是充满活力的一天！' });
    } else if (hour >= 11 && hour < 17) {
      setGreeting({ ja: 'こんにちは！', zh: '下午好，继续保持专注、笃行不怠！' });
    } else {
      setGreeting({ ja: 'こんばんは！', zh: '晚上好，在静谧的夜里温故而知新！' });
    }
  }, [triggerRefresh]);

  return (
    <div className="space-y-8 animate-fade-in" id="welcome_home_panel">
      
      {/* 1. Dynamic Greeting Card - Clean minimalist light theme banner */}
      <div className="relative overflow-hidden bg-white p-8 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="absolute top-0 right-0 w-48 h-48 bg-slate-50 rounded-full blur-2xl transform translate-x-8 -translate-y-8"></div>
        
        <div className="relative space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-full text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            <span>离线日语学习引擎 / Offline Engine</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-light tracking-tight text-slate-900 sm:text-4xl">
              {greeting.ja} <span className="font-semibold text-indigo-600">日本語</span>
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed font-normal">
              {greeting.zh} 所有词本、进度与错题档案完全托管保存在此，内置现代轻量化极简布局，安心备考，心无旁骛。
            </p>
          </div>
        </div>
      </div>

      {/* 2. Stats Dashboard bento grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Verbs Progress Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/70 shadow-xs flex items-center gap-4 hover:border-slate-300 transition-all">
          <div className="p-3 bg-slate-50 text-slate-700 rounded-lg border border-slate-100">
            <Layers className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">动词词库进度</p>
            <p className="text-xl font-semibold text-slate-800 mt-0.5">
              {stats.learnedVerbs} <span className="text-xs font-normal text-slate-400">/ {stats.totalVerbs}</span>
            </p>
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">已标记掌握/熟练过滤</p>
          </div>
        </div>

        {/* Regular Words Progress Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/70 shadow-xs flex items-center gap-4 hover:border-slate-300 transition-all">
          <div className="p-3 bg-slate-50 text-slate-700 rounded-lg border border-slate-100">
            <BookOpen className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">普通词汇进度</p>
            <p className="text-xl font-semibold text-slate-800 mt-0.5">
              {stats.learnedWords} <span className="text-xs font-normal text-slate-400">/ {stats.totalWords}</span>
            </p>
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">已标记排除不再出现</p>
          </div>
        </div>

        {/* Review Deck Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/70 shadow-xs flex items-center gap-4 hover:border-slate-300 transition-all">
          <div className="p-3 bg-slate-50 text-slate-700 rounded-lg border border-slate-100">
            <Bookmark className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">待复习错题卡</p>
            <p className="text-xl font-semibold text-slate-800 mt-0.5">
              {stats.reviewVerbs + stats.reviewWords}
            </p>
            <p className="text-[10px] text-rose-600 font-semibold mt-0.5">需要高频错题巩固</p>
          </div>
        </div>

        {/* Active Learning Hours or Streaks mock */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/70 shadow-xs flex items-center gap-4 hover:border-slate-300 transition-all">
          <div className="p-3 bg-slate-50 text-slate-700 rounded-lg border border-slate-100">
            <Flame className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">专注自习状态</p>
            <p className="text-xl font-semibold text-slate-800 mt-0.5">自适应 (Ready)</p>
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">本地存储极低延迟</p>
          </div>
        </div>
      </div>

      {/* 3. Navigation modules layout */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">核心学习与测验版图 / Modules Map</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Module 1: Verb Practicing */}
          <div 
            onClick={() => onNavigate('verbs')}
            className="group cursor-pointer bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs hover:border-indigo-500/50 hover:bg-slate-50/30 transition-all duration-200 text-left space-y-4 relative overflow-hidden"
          >
            <div className="flex justify-between items-start">
              <span className="p-2.5 bg-slate-50 text-indigo-600 rounded-lg border border-slate-100">
                <Layers className="h-5 w-5" />
              </span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded">模块一 / 01</span>
            </div>
            
            <div className="space-y-1">
              <h4 className="text-base font-semibold text-slate-800 group-hover:text-indigo-600 transition-all flex items-center gap-1">
                <span>动词变形训练</span>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transform group-hover:translate-x-1 duration-200" />
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                随机抽取动词，自测旗下 包括否定形、て形、た形、命令形、使役形、意志形等在内的 14 种形态规则，辅助您完美战胜动词变形。
              </p>
            </div>
          </div>

          {/* Module 2: Word Practicing */}
          <div 
            onClick={() => onNavigate('words')}
            className="group cursor-pointer bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs hover:border-emerald-500/50 hover:bg-slate-50/30 transition-all duration-200 text-left space-y-4 relative overflow-hidden"
          >
            <div className="flex justify-between items-start">
              <span className="p-2.5 bg-slate-50 text-emerald-600 rounded-lg border border-slate-100">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded">模块二 / 02</span>
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-semibold text-slate-800 group-hover:text-emerald-600 transition-all flex items-center gap-1">
                <span>单词拼默写本</span>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transform group-hover:translate-x-1 duration-200" />
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                包含中文译假名、假名译中文、日汉字拼读在内的 3 种挑战模式。内置 Speech API 本地自然朗读，强化语感与笔感。
              </p>
            </div>
          </div>

          {/* Module 3: Review notebook */}
          <div 
            onClick={() => onNavigate('review')}
            className="group cursor-pointer bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs hover:border-rose-500/50 hover:bg-slate-50/30 transition-all duration-200 text-left space-y-4 relative overflow-hidden"
          >
            <div className="flex justify-between items-start">
              <span className="p-2.5 bg-slate-50 text-rose-600 rounded-lg border border-slate-100">
                <Bookmark className="h-5 w-5" />
              </span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded">模块三 / 03</span>
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-semibold text-slate-800 group-hover:text-rose-600 transition-all flex items-center gap-1">
                <span>错题纠偏复习</span>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transform group-hover:translate-x-1 duration-200" />
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                集中复习做错或手动收藏的生词。定制化的快捷测试形态迅速打扫脑中残存的混淆盲点。
              </p>
            </div>
          </div>

          {/* Module 4: Data Management */}
          <div 
            onClick={() => onNavigate('data')}
            className="group cursor-pointer bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs hover:border-amber-500/50 hover:bg-slate-50/30 transition-all duration-200 text-left space-y-4 relative overflow-hidden"
          >
            <div className="flex justify-between items-start">
              <span className="p-2.5 bg-slate-50 text-amber-600 rounded-lg border border-slate-100">
                <Database className="h-5 w-5" />
              </span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded">数据核心 / 04</span>
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-semibold text-slate-800 group-hover:text-amber-600 transition-all flex items-center gap-1">
                <span>数据与词库管理</span>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transform group-hover:translate-x-1 duration-200" />
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                导入您的动词和单词文本、合并您的新词本，或手动添加、删改、纠错数据库，亦支持一键本地备份（导出纯文本形式）。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, startTransition } from 'react';
import HomePage from './pages/HomePage';
import VerbPage from './pages/VerbPage';
import WordPage from './pages/WordPage';
import ReviewPage from './pages/ReviewPage';
import DataPage from './pages/DataPage';
import { 
  Home, Layers, BookOpen, Bookmark, Database, Menu, X, Sparkles, GraduationCap
} from 'lucide-react';

type Tab = 'home' | 'verbs' | 'words' | 'review' | 'data';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleTabChange = (tab: Tab) => {
    startTransition(() => {
      setActiveTab(tab);
      setIsMobileMenuOpen(false);
    });
  };

  const forceStatsRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const navItems = [
    { id: 'home', label: '首页看板', icon: Home },
    { id: 'verbs', label: '动词变形训练', icon: Layers },
    { id: 'words', label: '单词默写', icon: BookOpen },
    { id: 'review', label: '错题复习本', icon: Bookmark },
    { id: 'data', label: '数据管理', icon: Database },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50/60 font-sans flex text-gray-800" id="app_root_shell">
      {/* 1. Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200/80 shrink-0 select-none">
        {/* Banner Logo */}
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-100 bg-white">
          <div className="p-1.5 bg-indigo-600 rounded-lg text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-gray-900 tracking-tight flex items-center gap-1">
              日本語学習助手
            </span>
            <span className="text-[10px] text-gray-400 font-bold block leading-none">JAPANESE ASSISTANT</span>
          </div>
        </div>

        {/* Sidebar Nav Items */}
        <nav className="flex-1 p-4 space-y-1 bg-white">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav_tab_${item.id}`}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-100 font-bold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Credit (Clean human literal credit, respectful) */}
        <div className="p-4 border-t border-slate-100 bg-white text-center">
          <div className="text-[10px] text-gray-400 font-semibold font-serif uppercase tracking-widest flex items-center justify-center gap-1">
            <Sparkles className="h-3 w-3 text-yellow-500" />
            <span>离线日语自习室</span>
          </div>
        </div>
      </aside>

      {/* 2. Mobile Header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-indigo-600 rounded-lg text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="font-bold text-xs text-gray-900 tracking-tight">日本語学習助手</span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1 px-2 border rounded-lg hover:bg-gray-50 text-gray-600"
            title="菜单"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-14 left-0 right-0 bg-white border-b border-gray-200 shadow-lg z-50 p-4 space-y-1 animate-fade-in">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Main Page Container */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {activeTab === 'home' && (
            <HomePage onNavigate={handleTabChange} triggerRefresh={refreshTrigger} />
          )}
          {activeTab === 'verbs' && <VerbPage />}
          {activeTab === 'words' && <WordPage />}
          {activeTab === 'review' && <ReviewPage />}
          {activeTab === 'data' && <DataPage onDataChange={forceStatsRefresh} />}
        </main>
      </div>
    </div>
  );
}


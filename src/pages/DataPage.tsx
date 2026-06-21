import React, { useState, useRef } from 'react';
import { 
  getVerbs, saveVerbs, getWords, saveWords, resetAllData, 
  getReviewVerbs, saveReviewVerbs, getReviewWords, saveReviewWords,
  getLearnedVerbs, saveLearnedVerbs, getLearnedWords, saveLearnedWords
} from '../services/StorageService';
import { parseVerbsTxt, parseWordsTxt, parseMinimalVerbsTxt } from '../utils/TxtParser';
import { Verb, Word } from '../types';
import { FileUp, Download, Plus, Search, Edit2, Trash2, HelpCircle } from 'lucide-react';

interface DataPageProps {
  onDataChange: () => void;
}

export default function DataPage({ onDataChange }: DataPageProps) {
  // Database lists
  const [verbs, setVerbs] = useState<Verb[]>(() => getVerbs());
  const [words, setWords] = useState<Word[]>(() => getWords());

  // Search and tabs
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'verbs' | 'words'>('verbs');

  // Verb Import Mode: 'standard' (3-line layout) or 'minimal' (2-line layout)
  const [verbImportMode, setVerbImportMode] = useState<'standard' | 'minimal'>('standard');

  // Input text paste areas
  const [rawTextVerbs, setRawTextVerbs] = useState('');
  const [rawTextWords, setRawTextWords] = useState('');

  // Manual Add / Edit Modals State
  const [isVerbModalOpen, setIsVerbModalOpen] = useState(false);
  const [editingVerb, setEditingVerb] = useState<Verb | null>(null);

  const [isWordModalOpen, setIsWordModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<Word | null>(null);

  // File Uploader Refs
  const verbFileRef = useRef<HTMLInputElement>(null);
  const wordFileRef = useRef<HTMLInputElement>(null);

  const [dragOverVerb, setDragOverVerb] = useState(false);
  const [dragOverWord, setDragOverWord] = useState(false);

  const handleRefresh = () => {
    setVerbs(getVerbs());
    setWords(getWords());
    onDataChange();
  };

  // Drag and drop events for Verbs
  const handleVerbDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverVerb(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      readAndParseFile(file, 'verbs');
    }
  };

  // Drag and drop events for Words
  const handleWordDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverWord(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      readAndParseFile(file, 'words');
    }
  };

  const readAndParseFile = (file: File, type: 'verbs' | 'words') => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (type === 'verbs') {
        const parsed = verbImportMode === 'standard' 
          ? parseVerbsTxt(text) 
          : parseMinimalVerbsTxt(text);
        if (parsed.length > 0) {
          // Unique Merge: avoid duplicate items by dictionary form
          const currentVerbs = getVerbs();
          const verbMap = new Map(currentVerbs.map(v => [v.dictionary.trim(), v]));
          let newCount = 0;
          parsed.forEach(v => {
            const dict = v.dictionary.trim();
            if (verbMap.has(dict)) {
              // Keeps existing review history/ID, updates values
              const existing = verbMap.get(dict)!;
              verbMap.set(dict, { ...v, id: existing.id });
            } else {
              verbMap.set(dict, v);
              newCount++;
            }
          });
          const merged = Array.from(verbMap.values());
          saveVerbs(merged);
          alert(`成功导入 ${parsed.length} 个动词变形！其中新增 ${newCount} 个，更新 ${parsed.length - newCount} 个已有动词。(已自动去重合并并保留历史记录)`);
          handleRefresh();
        } else {
          alert('未能识别任何动词，请检查文件格式是否与所选导入配置相符。');
        }
      } else {
        const parsed = parseWordsTxt(text);
        if (parsed.length > 0) {
          // Unique Merge: avoid duplicate items by pronunciation and kanji
          const currentWords = getWords();
          const wordMap = new Map(currentWords.map(w => [`${w.kana.trim()}_${(w.kanji || '').trim()}`, w]));
          let newCount = 0;
          parsed.forEach(w => {
            const key = `${w.kana.trim()}_${(w.kanji || '').trim()}`;
            if (wordMap.has(key)) {
              const existing = wordMap.get(key)!;
              wordMap.set(key, { ...w, id: existing.id });
            } else {
              wordMap.set(key, w);
              newCount++;
            }
          });
          const merged = Array.from(wordMap.values());
          saveWords(merged);
          alert(`成功导入 ${parsed.length} 个普通单词！其中新增 ${newCount} 个，更新 ${parsed.length - newCount} 个已有单词。(已自动去重合并并保留历史记录)`);
          handleRefresh();
        } else {
          alert('未能识别任何单词，请检查文件格式。');
        }
      }
    };
    reader.readAsText(file);
  };

  const handlePasteVerbs = () => {
    if (!rawTextVerbs.trim()) return;
    const parsed = verbImportMode === 'standard' 
      ? parseVerbsTxt(rawTextVerbs) 
      : parseMinimalVerbsTxt(rawTextVerbs);
    if (parsed.length > 0) {
      // Unique Merge: avoid duplicate items by dictionary form
      const currentVerbs = getVerbs();
      const verbMap = new Map(currentVerbs.map(v => [v.dictionary.trim(), v]));
      let newCount = 0;
      parsed.forEach(v => {
        const dict = v.dictionary.trim();
        if (verbMap.has(dict)) {
          const existing = verbMap.get(dict)!;
          verbMap.set(dict, { ...v, id: existing.id });
        } else {
          verbMap.set(dict, v);
          newCount++;
        }
      });
      const merged = Array.from(verbMap.values());
      saveVerbs(merged);
      setRawTextVerbs('');
      alert(`成功导入 ${parsed.length} 个动词变形！其中新增 ${newCount} 个，更新 ${parsed.length - newCount} 个已有动词。(已自动去重合并并保留历史记录)`);
      handleRefresh();
    } else {
      alert('无法解析动词，请确认所选格式与贴入内容相符。');
    }
  };

  const handlePasteWords = () => {
    if (!rawTextWords.trim()) return;
    const parsed = parseWordsTxt(rawTextWords);
    if (parsed.length > 0) {
      // Unique Merge: avoid duplicate items by pronunciation and kanji
      const currentWords = getWords();
      const wordMap = new Map(currentWords.map(w => [`${w.kana.trim()}_${(w.kanji || '').trim()}`, w]));
      let newCount = 0;
      parsed.forEach(w => {
        const key = `${w.kana.trim()}_${(w.kanji || '').trim()}`;
        if (wordMap.has(key)) {
          const existing = wordMap.get(key)!;
          wordMap.set(key, { ...w, id: existing.id });
        } else {
          wordMap.set(key, w);
          newCount++;
        }
      });
      const merged = Array.from(wordMap.values());
      saveWords(merged);
      setRawTextWords('');
      alert(`成功从文本导入 ${parsed.length} 个普通单词！其中新增 ${newCount} 个，更新 ${parsed.length - newCount} 个已有单词。(已自动去重合并)`);
      handleRefresh();
    } else {
      alert('无法解析单词，请确认按换行格式输入（第一行为假名，第二行如有为汉字/释义）。');
    }
  };

  const handleDeleteVerb = (id: string) => {
    if (window.confirm('确定要删除这个动词吗？')) {
      const filtered = verbs.filter(v => v.id !== id);
      saveVerbs(filtered);
      // Remove from review
      const rev = getReviewVerbs().filter(rId => rId !== id);
      saveReviewVerbs(rev);
      // Remove from learned
      const learned = getLearnedVerbs();
      delete learned[id];
      saveLearnedVerbs(learned);
      handleRefresh();
    }
  };

  const handleDeleteWord = (id: string) => {
    if (window.confirm('确定要删除这个单词吗？')) {
      const filtered = words.filter(w => w.id !== id);
      saveWords(filtered);
      // Remove from review
      const rev = getReviewWords().filter(rId => rId !== id);
      saveReviewWords(rev);
      // Remove from learned
      const learned = getLearnedWords();
      delete learned[id];
      saveLearnedWords(learned);
      handleRefresh();
    }
  };

  // Save manual added/edited verb
  const handleSaveVerbSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const itemData: Partial<Verb> = {
      kana: formData.get('kana') as string,
      kanji: formData.get('kanji') as string,
      group: Number(formData.get('group')) as 1 | 2 | 3,
      dictionary: formData.get('dictionary') as string,
      teForm: formData.get('teForm') as string,
      taForm: formData.get('taForm') as string,
      meaning: formData.get('meaning') as string,
    };

    const currentList = getVerbs();
    if (editingVerb) {
      // Edit
      const updated = currentList.map(v => v.id === editingVerb.id ? { ...v, ...itemData } as Verb : v);
      saveVerbs(updated);
    } else {
      // New
      const newItem: Verb = {
        id: `v_${Date.now()}`,
        ...itemData,
      } as Verb;
      currentList.unshift(newItem);
      saveVerbs(currentList);
    }

    setIsVerbModalOpen(false);
    setEditingVerb(null);
    handleRefresh();
  };

  // Save manual added/edited word
  const handleSaveWordSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const itemData: Partial<Word> = {
      kana: formData.get('kana') as string,
      meaning: formData.get('meaning') as string,
      lesson: formData.get('lesson') as string || '手动添加',
    };

    const currentList = getWords();
    if (editingWord) {
      // Edit
      const updated = currentList.map(w => w.id === editingWord.id ? { ...w, ...itemData } as Word : w);
      saveWords(updated);
    } else {
      // New
      const newItem: Word = {
        id: `w_${Date.now()}`,
        ...itemData,
      } as Word;
      currentList.unshift(newItem);
      saveWords(currentList);
    }

    setIsWordModalOpen(false);
    setEditingWord(null);
    handleRefresh();
  };

  const handleExportVerbs = () => {
    let out = '';
    verbs.forEach(v => {
      out += `${v.kana}\n`;
      out += `${v.kanji} ${v.group} ${v.dictionary} ${v.teForm} ${v.taForm}\n`;
      out += `${v.meaning}\n`;
    });
    downloadTxtFile(out, 'verbs_export.txt');
  };

  const handleExportWords = () => {
    let out = '';
    let currentLesson = '';
    words.forEach(w => {
      if (w.lesson && w.lesson !== currentLesson) {
        currentLesson = w.lesson;
        out += `\n${currentLesson.replace(/第\s*|\s*课/g, '')}\n`;
      }
      out += `${w.kana}\n`;
      if (w.meaning && w.meaning !== w.kana) {
        out += `${w.meaning}\n`;
      }
    });
    downloadTxtFile(out.trim(), 'words_export.txt');
  };

  const downloadTxtFile = (content: string, fileName: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetApp = () => {
    if (window.confirm('警告：确定要清空和初始化所有词库吗？您的自定义单词和复习记录均会被清除，应用将恢复至初始状态。')) {
      resetAllData();
      handleRefresh();
      alert('已成功清空所有的自定义数据并完成出厂初始化。');
    }
  };

  // Filter lists based on search query
  const filteredVerbs = verbs.filter(v => 
    v.kana.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.kanji.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.dictionary.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.meaning.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredWords = words.filter(w => 
    w.kana.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (w.kanji && w.kanji.toLowerCase().includes(searchQuery.toLowerCase())) ||
    w.meaning.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (w.lesson && w.lesson.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-8 animate-fade-in pb-16" id="data_management_panel">
      {/* Upper overview stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-xs border border-gray-100">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">数据与词库管理</h2>
          <p className="text-sm text-gray-500 mt-1">管理、导入及导出该学习助手内的所有数据。完全离线持久，不收集个人隐私。</p>
        </div>
        <button
          onClick={handleResetApp}
          className="px-4 py-2 border border-red-200 text-red-600 bg-red-50/50 hover:bg-red-50 rounded-xl text-sm font-medium transition-all active:scale-95"
        >
          全库还原与重置
        </button>
      </div>

      {/* Grid containing import boxes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verb import */}
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-gray-100 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <span>导入动词变形库</span>
              <div className="group relative">
                <HelpCircle className="h-4 w-4 text-gray-400 hover:text-gray-600 cursor-pointer" />
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-72 bg-gray-900 text-white text-xs p-3 rounded-lg hidden group-hover:block z-50 shadow-lg leading-relaxed">
                  格式一（标准三行）：<br/>
                  みます<br/>
                  见ます 2 みる みて みた<br/>
                  看见<br/><br/>
                  格式二（极简双行，自动生成和变形）：<br/>
                  うちあげる (或うつ)<br/>
                  打ち上げる 2 (或打つ 1)
                </div>
              </div>
            </h3>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full animate-pulse-slow">
              当前共 {verbs.length} 个
            </span>
          </div>

          {/* Import Format Selector */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">导入文本结构 / Import Format</span>
              <span className="text-[10px] text-xs text-indigo-600 font-bold bg-indigo-50 px-1 py-0.2 rounded">去重合并功能已开启</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/40 rounded-lg">
              <button
                type="button"
                onClick={() => setVerbImportMode('standard')}
                className={`py-1 rounded text-xs font-medium cursor-pointer transition-all ${
                  verbImportMode === 'standard' 
                    ? 'bg-white text-slate-800 shadow-xs border border-slate-200/50' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                标准三行 (ます与变形明细)
              </button>
              <button
                type="button"
                onClick={() => setVerbImportMode('minimal')}
                className={`py-1 rounded text-xs font-medium cursor-pointer transition-all ${
                  verbImportMode === 'minimal' 
                    ? 'bg-indigo-600 text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                极简双行 (原型/发音/分类即刻变形)
              </button>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed font-normal">
              {verbImportMode === 'standard' 
                ? '支持完整ます形、原形及て/た形映射。推荐词库全备时使用。' 
                : '高能模式！只需填入“原形读音”与“原形+分类”，引擎会自动为您计算ます形与て/た形（如：たべる \\n 食べる 2 自动转为たべます / 食べる / 食べて），省心好用。'}
            </p>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOverVerb(true); }}
            onDragLeave={() => setDragOverVerb(false)}
            onDrop={handleVerbDrop}
            onClick={() => verbFileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
              dragOverVerb ? 'border-indigo-500 bg-indigo-50/55' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="file"
              ref={verbFileRef}
              onChange={(e) => e.target.files?.[0] && readAndParseFile(e.target.files[0], 'verbs')}
              className="hidden"
              accept=".txt"
            />
            <FileUp className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">点击并上传 或拖拽 .txt 文件到此</p>
            <p className="text-xs text-gray-400 mt-1">
              {verbImportMode === 'standard' ? '符合标准三行结构的日语动词文本文件' : '符合双行结构（首行假名发音，次行原型 组类）的文本文件'}
            </p>
          </div>

          <details className="text-xs text-gray-500">
            <summary className="cursor-pointer hover:text-gray-800 font-medium select-none">或者：黏贴纯文本直接导入</summary>
            <div className="mt-2 space-y-2">
              <textarea
                value={rawTextVerbs}
                onChange={e => setRawTextVerbs(e.target.value)}
                placeholder={verbImportMode === 'standard' 
                  ? "在此粘贴动词数据块，格式如（三行一组）：\nみます\n见ます 2 みる みて みた\n看见"
                  : "在此粘贴极简格式动词块，格式如（两行一组）：\nうちあげる\n打ち上げる 2\nたべる\n食べる 2"}
                className="w-full h-32 p-2 border border-slate-200 rounded-lg font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
              />
              <button
                onClick={handlePasteVerbs}
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all cursor-pointer"
              >
                解析并合并到词库
              </button>
            </div>
          </details>
        </div>

        {/* Word import */}
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-gray-100 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <span>导入普通单词库</span>
              <div className="group relative">
                <HelpCircle className="h-4 w-4 text-gray-400 hover:text-gray-600 cursor-pointer" />
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-72 bg-gray-900 text-white text-xs p-3 rounded-lg hidden group-hover:block z-50 shadow-lg leading-relaxed">
                  格式示例：两行为一组词。<br/>
                  第一行为假名：せんしゅう<br/>
                  第二行为汉字/拼写：先週<br/>
                  可以使用以纯数字（如 “11” or “６６６６”）组成的行来分隔并定义新的“课程名/章节”。
                </div>
              </div>
            </h3>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              当前共 {words.length} 个
            </span>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOverWord(true); }}
            onDragLeave={() => setDragOverWord(false)}
            onDrop={handleWordDrop}
            onClick={() => wordFileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
              dragOverWord ? 'border-emerald-500 bg-emerald-50/55' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="file"
              ref={wordFileRef}
              onChange={(e) => e.target.files?.[0] && readAndParseFile(e.target.files[0], 'words')}
              className="hidden"
              accept=".txt"
            />
            <FileUp className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">点击并上传 或拖拽 .txt 文件到此</p>
            <p className="text-xs text-gray-400 mt-1">支持课时分隔以及单词释义的纯文本文件</p>
          </div>

          <details className="text-xs text-gray-500">
            <summary className="cursor-pointer hover:text-gray-800 font-medium select-none">或者：黏贴纯文本直接导入</summary>
            <div className="mt-2 space-y-2">
              <textarea
                value={rawTextWords}
                onChange={e => setRawTextWords(e.target.value)}
                placeholder="在此粘贴单词卡数据... 如：&#10;６６６６ (定义第六课)&#10;らいげつ&#10;来月&#10;せんげつ&#10;先月"
                className="w-full h-32 p-2 border border-gray-200 rounded-lg font-mono text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
              <button
                onClick={handlePasteWords}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-all"
              >
                解析并合并到词库
              </button>
            </div>
          </details>
        </div>
      </div>

      {/* Main browser table with filters and searches */}
      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex border border-gray-200 p-1 rounded-xl bg-gray-50/50">
              <button
                onClick={() => { setActiveTab('verbs'); setSearchQuery(''); }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'verbs' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                动词词库 ({verbs.length})
              </button>
              <button
                onClick={() => { setActiveTab('words'); setSearchQuery(''); }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'words' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                普通单词库 ({words.length})
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                id="export_btn"
                onClick={activeTab === 'verbs' ? handleExportVerbs : handleExportWords}
                className="w-full sm:w-auto px-3.5 py-1.5 border border-gray-200 hover:border-gray-300 rounded-xl text-sm font-medium flex items-center justify-center gap-2 text-gray-600 hover:text-gray-800 active:scale-95 transition-all"
              >
                <Download className="h-4 w-4" />
                导出当前词库 (txt)
              </button>
              <button
                id="add_btn"
                onClick={() => activeTab === 'verbs' ? setIsVerbModalOpen(true) : setIsWordModalOpen(true)}
                className="w-full sm:w-auto px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                新增{activeTab === 'verbs' ? '动词' : '单词'}
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder={`搜索 假名/汉字/释义/分类中的 ${activeTab === 'verbs' ? '动词' : '单词'}...`}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-indigo-500 hover:border-gray-300 rounded-xl text-sm focus:outline-hidden transition-all focus:bg-white"
            />
          </div>
        </div>

        {/* List of items */}
        <div className="overflow-x-auto max-h-[480px]">
          {activeTab === 'verbs' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 border-b border-gray-100">
                  <th className="px-6 py-3.5">原型 (辞书形)</th>
                  <th className="px-6 py-3.5 text-center">分类</th>
                  <th className="px-6 py-3.5">て/た形</th>
                  <th className="px-6 py-3.5">ます形 (礼貌)</th>
                  <th className="px-6 py-3.5">核心释义</th>
                  <th className="px-6 py-3.5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {filteredVerbs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">未找到符合搜索条件的动词</td>
                  </tr>
                ) : (
                  filteredVerbs.map(v => (
                    <tr key={v.id} className="hover:bg-gray-50/50 transition-all">
                      {/* 1. 原型 (辞书形) */}
                      <td className="px-6 py-3.5 font-medium text-gray-900 font-mono">{v.dictionary}</td>
                      
                      {/* 2. 分类 */}
                      <td className="px-6 py-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded-sm text-xs font-bold leading-none ${
                          v.group === 1 ? 'bg-amber-100 text-amber-800' :
                          v.group === 2 ? 'bg-sky-100 text-sky-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {v.group}类
                        </span>
                      </td>

                      {/* 3. て/た形 */}
                      <td className="px-6 py-3.5 text-xs">
                        <div className="flex gap-1.5 font-mono">
                          <span className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded-xs" title="て形">{v.teForm}</span>
                          <span className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded-xs" title="た形">{v.taForm}</span>
                        </div>
                      </td>

                      {/* 4. ます形 */}
                      <td className="px-6 py-3.5">
                        <span className="font-semibold text-indigo-700">{v.kanji}</span>
                        <span className="text-xs text-slate-400 font-normal ml-1.5 font-mono">({v.kana})</span>
                      </td>

                      {/* 5. 核心释义 */}
                      <td className="px-6 py-3.5 font-normal max-w-[200px] truncate text-gray-500" title={v.meaning}>
                        {v.meaning}
                      </td>

                      {/* 6. 操作 */}
                      <td className="px-6 py-3.5 text-right text-xs">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingVerb(v); setIsVerbModalOpen(true); }}
                            className="p-1 px-2 border border-gray-200 text-gray-600 rounded-md hover:text-indigo-600 hover:border-indigo-200 transition-all cursor-pointer bg-white"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteVerb(v.id)}
                            className="p-1 px-2 border border-gray-200 text-gray-600 rounded-md hover:text-red-600 hover:border-red-200 transition-all cursor-pointer bg-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 border-b border-gray-100">
                  <th className="px-6 py-3.5">假名</th>
                  <th className="px-6 py-3.5">汉字/标记</th>
                  <th className="px-6 py-3.5">所属课时/分类</th>
                  <th className="px-6 py-3.5">释义</th>
                  <th className="px-6 py-3.5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm string-gray-700">
                {filteredWords.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-400">未找到符合搜索条件的单词</td>
                  </tr>
                ) : (
                  filteredWords.map(w => (
                    <tr key={w.id} className="hover:bg-gray-50/50 transition-all">
                      <td className="px-6 py-3.5 font-medium text-gray-900">{w.kana}</td>
                      <td className="px-6 py-3.5 font-medium text-emerald-700">{w.kanji || '-'}</td>
                      <td className="px-6 py-3.5 text-xs text-gray-500">
                        <span className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full font-medium">
                          {w.lesson || '默认分类'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 max-w-[320px] truncate text-gray-500" title={w.meaning}>{w.meaning}</td>
                      <td className="px-6 py-3.5 text-right text-xs">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingWord(w); setIsWordModalOpen(true); }}
                            className="p-1 px-2 border border-gray-200 text-gray-600 rounded-md hover:text-emerald-600 hover:border-emerald-200 transition-all"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteWord(w.id)}
                            className="p-1 px-2 border border-gray-200 text-gray-600 rounded-md hover:text-red-600 hover:border-red-200 transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Manual Verb Add/Edit Dialog */}
      {isVerbModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">
              {editingVerb ? '编辑动词数据' : '新建动词数据'}
            </h3>
            <form onSubmit={handleSaveVerbSubmit} className="space-y-4 text-sm text-gray-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">假名 (Masu-Polite)</label>
                  <input
                    type="text"
                    name="kana"
                    required
                    defaultValue={editingVerb?.kana || ''}
                    placeholder="e.g. いきます"
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">汉字形式 (Masu-Polite)</label>
                  <input
                    type="text"
                    name="kanji"
                    required
                    defaultValue={editingVerb?.kanji || ''}
                    placeholder="e.g. 行きます"
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">原形 (辞书形)</label>
                  <input
                    type="text"
                    name="dictionary"
                    required
                    defaultValue={editingVerb?.dictionary || ''}
                    placeholder="e.g. 行く"
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">动词分类</label>
                  <select
                    name="group"
                    required
                    defaultValue={editingVerb?.group || 1}
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500 bg-white"
                  >
                    <option value={1}>1类动词 (五段)</option>
                    <option value={2}>2类动词 (一段)</option>
                    <option value={3}>3类动词 (サ变/カ变)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">て形</label>
                  <input
                    type="text"
                    name="teForm"
                    defaultValue={editingVerb?.teForm || ''}
                    placeholder="e.g. 行って (留空则使用引擎生成)"
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">た形（过去形）</label>
                  <input
                    type="text"
                    name="taForm"
                    defaultValue={editingVerb?.taForm || ''}
                    placeholder="e.g. 行った (留空则使用引擎生成)"
                    className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">中文翻译/释义</label>
                <input
                  type="text"
                  name="meaning"
                  required
                  defaultValue={editingVerb?.meaning || ''}
                  placeholder="e.g. 去，前往"
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsVerbModalOpen(false); setEditingVerb(null); }}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-full text-xs font-semibold transition-all"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-xs font-semibold transition-all shadow-sm"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Word Add/Edit Dialog */}
      {isWordModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">
              {editingWord ? '编辑单词数据' : '新建单词数据'}
            </h3>
            <form onSubmit={handleSaveWordSubmit} className="space-y-4 text-sm text-gray-700">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">假名/读音</label>
                <input
                  type="text"
                  name="kana"
                  required
                  defaultValue={editingWord?.kana || ''}
                  placeholder="e.g. れんらく"
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">汉字形式/中文释义组合</label>
                <input
                  type="text"
                  name="meaning"
                  required
                  defaultValue={editingWord?.meaning || ''}
                  placeholder="e.g. 連絡 (或直接写翻译：电话联络)"
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">所属课时/分类标签</label>
                <input
                  type="text"
                  name="lesson"
                  defaultValue={editingWord?.lesson || ''}
                  placeholder="e.g. 第 6 课 (选填，留空标记为“手动添加”)"
                  className="w-full p-2 border border-gray-200 rounded-lg focus:outline-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsWordModalOpen(false); setEditingWord(null); }}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-full text-xs font-semibold transition-all"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold transition-all shadow-sm"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

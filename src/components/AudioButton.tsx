import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';

interface AudioButtonProps {
  text: string;
  className?: string;
}

export default function AudioButton({ text, className = '' }: AudioButtonProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  const speak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!('speechSynthesis' in window)) {
      alert('您的浏览器不支持语音合成，请尝试使用 Chrome / Edge 浏览器。');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      // Japanese study speed: 0.8 is comfortable for listening to fine conjugations
      utterance.rate = 0.8; 

      // Find Japanese voice optionally
      const voices = window.speechSynthesis.getVoices();
      const jaVoice = voices.find(v => v.lang === 'ja-JP' || v.lang.toLowerCase().replace('_', '-').startsWith('ja'));
      if (jaVoice) {
        utterance.voice = jaVoice;
      }

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utterance);

      // Webkit SpeechSynthesis Chrome load issues fallback
      // Sometimes onstart doesn't fire immediately
      setTimeout(() => {
        if (window.speechSynthesis.speaking && !isPlaying) {
          setIsPlaying(true);
        }
      }, 50);

    } catch (e) {
      console.error('Speech synthesis error:', e);
      setIsPlaying(false);
    }
  };

  return (
    <button
      id={`audio_btn_${text.replace(/\s+/g, '_')}`}
      type="button"
      onClick={speak}
      className={`inline-flex items-center justify-center p-2 rounded-full border bg-white shadow-xs hover:bg-gray-50 transition-all ${
        isPlaying
          ? 'text-indigo-600 border-indigo-200 bg-indigo-50/50 scale-102 ring-2 ring-indigo-100'
          : 'text-gray-600 border-gray-200 hover:text-gray-900 shadow-sm'
      } active:scale-95 duration-150 ${className}`}
      title="朗读 (平假名/汉字)"
    >
      <Volume2 className="h-5 w-5" />
    </button>
  );
}

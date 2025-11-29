import React, { useState, useEffect } from 'react';
import { Palette } from 'lucide-react';
import { TimeDisplayProps } from '../types';

type Theme = {
  id: string;
  name: string;
  classes: string;
  subtext: string;
};

const themes: Theme[] = [
  { 
    id: 'aurora', 
    name: 'Aurora', 
    classes: 'bg-clip-text text-transparent bg-gradient-to-br from-blue-400 to-purple-200 shadow-blue-500/10 drop-shadow-2xl',
    subtext: 'text-slate-400'
  },
  { 
    id: 'neon', 
    name: 'Neon', 
    classes: 'text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.6)] font-bold',
    subtext: 'text-green-600/70 drop-shadow-[0_0_5px_rgba(74,222,128,0.4)]'
  },
  { 
    id: 'sunset', 
    name: 'Sunset', 
    classes: 'bg-clip-text text-transparent bg-gradient-to-tr from-amber-400 to-rose-600 drop-shadow-lg',
    subtext: 'text-rose-400/80'
  },
  { 
    id: 'zen', 
    name: 'Zen', 
    classes: 'text-slate-200 drop-shadow-md font-light',
    subtext: 'text-slate-500'
  }
];

export const Clock: React.FC<TimeDisplayProps> = ({ isFullScreen }) => {
  const [time, setTime] = useState(new Date());
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const toggleTheme = () => {
    setCurrentThemeIndex((prev) => (prev + 1) % themes.length);
  };

  const currentTheme = themes[currentThemeIndex];

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="flex flex-col items-center justify-center animate-in fade-in duration-700 relative group">
      <h1 className={`${isFullScreen ? 'text-[15vw]' : 'text-[18vw] md:text-[12rem]'} font-mono leading-none tracking-tight select-none transition-all duration-500 ${currentTheme.classes}`}>
        {formatTime(time)}
      </h1>
      <p className={`mt-4 ${isFullScreen ? 'text-2xl opacity-60' : 'text-xl md:text-3xl'} font-light tracking-widest uppercase transition-colors duration-500 ${currentTheme.subtext}`}>
        {formatDate(time)}
      </p>

      {/* Theme Switcher - shows on hover or always if not fullscreen */}
      <button 
        onClick={toggleTheme}
        className={`mt-8 p-3 rounded-full bg-surface/30 hover:bg-surface border border-slate-700/50 hover:border-slate-500 transition-all text-slate-400 hover:text-white ${isFullScreen ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}
        title={`Тема: ${currentTheme.name}`}
      >
        <div className="flex items-center gap-2">
           <Palette size={20} />
           {!isFullScreen && <span className="text-sm font-medium">{currentTheme.name}</span>}
        </div>
      </button>
    </div>
  );
};
import React, { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { TimeDisplayProps } from '../types';

type Theme = {
  id: string;
  name: string;
  classes: string;
  subtext: string;
};

const THEME_STORAGE_KEY = 'zentime:clock-theme';

const themes: Theme[] = [
  {
    id: 'aurora',
    name: 'Aurora',
    classes:
      'bg-clip-text text-transparent bg-gradient-to-br from-blue-400 to-purple-200 shadow-blue-500/10 drop-shadow-2xl',
    subtext: 'text-slate-400',
  },
  {
    id: 'neon',
    name: 'Neon',
    classes: 'text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.6)] font-bold',
    subtext: 'text-green-600/70 drop-shadow-[0_0_5px_rgba(74,222,128,0.4)]',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    classes: 'bg-clip-text text-transparent bg-gradient-to-tr from-amber-400 to-rose-600 drop-shadow-lg',
    subtext: 'text-rose-400/80',
  },
  {
    id: 'zen',
    name: 'Zen',
    classes: 'text-slate-200 drop-shadow-md font-light',
    subtext: 'text-slate-500',
  },
];

const readStoredThemeIndex = (): number => {
  try {
    const storedId = window.localStorage.getItem(THEME_STORAGE_KEY);
    const index = themes.findIndex((theme) => theme.id === storedId);
    return index >= 0 ? index : 0;
  } catch {
    return 0;
  }
};

export const Clock: React.FC<TimeDisplayProps> = ({ isFullScreen }) => {
  const [time, setTime] = useState(() => new Date());
  const [currentThemeIndex, setCurrentThemeIndex] = useState(readStoredThemeIndex);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themes[currentThemeIndex].id);
    } catch {
      // Приватный режим или переполненное хранилище — тема просто не запомнится.
    }
  }, [currentThemeIndex]);

  const currentTheme = themes[currentThemeIndex];

  const toggleTheme = () => {
    setCurrentThemeIndex((prev) => (prev + 1) % themes.length);
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  const formatDate = (date: Date) =>
    date.toLocaleDateString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  return (
    <div className="relative flex flex-col items-center justify-center animate-in fade-in duration-700">
      <h1
        aria-label={`Текущее время: ${formatTime(time)}`}
        className={`${
          isFullScreen ? 'text-[15vw]' : 'text-[18vw] md:text-[12rem]'
        } select-none font-mono leading-none tracking-tight transition-all duration-500 ${currentTheme.classes}`}
      >
        {formatTime(time)}
      </h1>
      <p
        className={`mt-4 ${
          isFullScreen ? 'text-2xl opacity-60' : 'text-xl md:text-3xl'
        } font-light uppercase tracking-widest transition-colors duration-500 ${currentTheme.subtext}`}
      >
        {formatDate(time)}
      </p>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Сменить тему часов. Текущая тема: ${currentTheme.name}`}
        title={`Тема: ${currentTheme.name}`}
        className={`group mt-8 flex items-center gap-2 rounded-full border border-slate-700/50 bg-surface/30 p-3 text-slate-400 transition-all hover:border-slate-500 hover:bg-surface hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
          isFullScreen ? 'opacity-30 hover:opacity-100 focus-visible:opacity-100' : 'opacity-100'
        }`}
      >
        <Palette size={20} aria-hidden="true" />
        {!isFullScreen && <span className="text-sm font-medium">{currentTheme.name}</span>}
      </button>
    </div>
  );
};

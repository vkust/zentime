import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock as ClockIcon, Maximize, Minimize, Timer as TimerIcon } from 'lucide-react';
import { ViewMode } from './types';
import { Clock } from './components/Clock';
import { Timer } from './components/Timer';

const CONTROLS_HIDE_DELAY_MS = 2500;

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.CLOCK);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [areControlsVisible, setAreControlsVisible] = useState(true);
  const hideTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const handleFullScreenChange = () => setIsFullScreen(Boolean(document.fullscreenElement));

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  useEffect(() => {
    document.title = view === ViewMode.CLOCK ? 'ZenTime — Часы' : 'ZenTime — Таймер';
  }, [view]);

  const cancelHide = useCallback(() => {
    if (hideTimeoutRef.current !== null) {
      window.clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    cancelHide();
    hideTimeoutRef.current = window.setTimeout(() => {
      setAreControlsVisible(false);
    }, CONTROLS_HIDE_DELAY_MS);
  }, [cancelHide]);

  // В полноэкранном режиме шапка появляется по движению мыши/тапу/нажатию клавиши
  // и снова прячется, чтобы не перекрывать циферблат.
  useEffect(() => {
    if (!isFullScreen) {
      cancelHide();
      setAreControlsVisible(true);
      return;
    }

    setAreControlsVisible(false);

    const revealControls = () => {
      setAreControlsVisible(true);
      scheduleHide();
    };

    window.addEventListener('pointermove', revealControls, { passive: true });
    window.addEventListener('keydown', revealControls);
    window.addEventListener('touchstart', revealControls, { passive: true });

    return () => {
      window.removeEventListener('pointermove', revealControls);
      window.removeEventListener('keydown', revealControls);
      window.removeEventListener('touchstart', revealControls);
      cancelHide();
    };
  }, [isFullScreen, cancelHide, scheduleHide]);

  useEffect(() => () => cancelHide(), [cancelHide]);

  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Не удалось переключить полноэкранный режим', error);
    }
  };

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-500 ${
        isFullScreen ? 'bg-black' : 'bg-background'
      }`}
    >
      {/* Navigation / Header */}
      <header
        onPointerEnter={cancelHide}
        onPointerLeave={isFullScreen ? scheduleHide : undefined}
        onFocus={cancelHide}
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 p-4 transition-all duration-300 md:p-6 ${
          !isFullScreen || areControlsVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-4 opacity-0'
        }`}
      >
        {/* Logo / Title */}
        <div className="flex select-none items-center gap-2 text-xl font-bold tracking-wider text-slate-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500" aria-hidden="true" />
          ZenTime
        </div>

        {/* View Switcher */}
        <nav
          aria-label="Режим отображения"
          className="flex rounded-full border border-slate-700/50 bg-surface/80 p-1 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setView(ViewMode.CLOCK)}
            aria-pressed={view === ViewMode.CLOCK}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
              view === ViewMode.CLOCK
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
            }`}
          >
            <ClockIcon size={16} aria-hidden="true" />
            <span className="hidden md:inline">Часы</span>
          </button>
          <button
            type="button"
            onClick={() => setView(ViewMode.TIMER)}
            aria-pressed={view === ViewMode.TIMER}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
              view === ViewMode.TIMER
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
            }`}
          >
            <TimerIcon size={16} aria-hidden="true" />
            <span className="hidden md:inline">Таймер</span>
          </button>
        </nav>

        {/* Fullscreen Toggle */}
        <button
          type="button"
          onClick={toggleFullScreen}
          aria-label={isFullScreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
          title={isFullScreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
          className="rounded-full border border-slate-700/30 bg-surface/50 p-3 text-slate-400 transition-all hover:border-slate-500 hover:bg-surface hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {isFullScreen ? (
            <Minimize size={20} aria-hidden="true" />
          ) : (
            <Maximize size={20} aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <main
        className={`relative flex flex-grow items-center justify-center overflow-hidden ${
          isFullScreen ? '' : 'pt-20'
        }`}
      >
        {/* Background Ambient Glows */}
        {!isFullScreen && (
          <>
            <div className="pointer-events-none absolute left-1/4 top-1/4 h-96 w-96 rounded-full bg-blue-600/10 mix-blend-screen blur-[100px]" />
            <div className="pointer-events-none absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-purple-600/10 mix-blend-screen blur-[100px]" />
          </>
        )}

        <div className="z-10 w-full px-4">
          {/* Оба вида остаются смонтированными, чтобы запущенный таймер
              и выбранная тема не сбрасывались при переключении вкладок. */}
          <div className={view === ViewMode.CLOCK ? '' : 'hidden'} aria-hidden={view !== ViewMode.CLOCK}>
            <Clock isFullScreen={isFullScreen} />
          </div>
          <div className={view === ViewMode.TIMER ? '' : 'hidden'} aria-hidden={view !== ViewMode.TIMER}>
            <Timer isFullScreen={isFullScreen} />
          </div>
        </div>
      </main>

      {/* Footer - Minimalist info */}
      {!isFullScreen && (
        <footer className="p-4 text-center text-xs tracking-wider text-slate-600">SIMPLE &amp; FOCUS</footer>
      )}
    </div>
  );
};

export default App;

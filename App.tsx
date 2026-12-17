import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock as ClockIcon, Maximize, Minimize, Timer as TimerIcon } from 'lucide-react';
import { ViewMode } from './types';
import { Clock } from './components/Clock';
import { Timer } from './components/Timer';
import { useTimer } from './hooks/useTimer';
import { formatTime } from './utils/time';

const CONTROLS_HIDE_DELAY_MS = 2500;

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.CLOCK);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [areControlsVisible, setAreControlsVisible] = useState(true);
  const [isFullscreenSupported] = useState(
    () =>
      typeof document !== 'undefined' &&
      Boolean(document.fullscreenEnabled) &&
      typeof document.documentElement.requestFullscreen === 'function',
  );
  const hideTimeoutRef = useRef<number | null>(null);

  const timer = useTimer();
  const { isRunning, isFinished, remaining } = timer;

  const isHeaderHidden = isFullScreen && !areControlsVisible;

  useEffect(() => {
    const handleFullScreenChange = () => setIsFullScreen(Boolean(document.fullscreenElement));

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  useEffect(() => {
    let nextTitle = view === ViewMode.CLOCK ? 'ZenTime — Часы' : 'ZenTime — Таймер';
    if (isFinished) {
      nextTitle = 'Время вышло — ZenTime';
    } else if (isRunning) {
      nextTitle = `${formatTime(remaining)} — ${nextTitle}`;
    }
    document.title = nextTitle;
  }, [view, isFinished, isRunning, remaining]);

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

  const toggleFullScreen = useCallback(async () => {
    if (!isFullscreenSupported) return;

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Не удалось переключить полноэкранный режим', error);
    }
  }, [isFullscreenSupported]);

  // Горячие клавиши приложения: 1 — часы, 2 — таймер, F — полноэкранный режим.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

      if (event.key === '1') {
        setView(ViewMode.CLOCK);
      } else if (event.key === '2') {
        setView(ViewMode.TIMER);
      } else if (event.key.toLowerCase() === 'f') {
        void toggleFullScreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleFullScreen]);

  const showTimerBadge = view === ViewMode.CLOCK && !isFullScreen && (isRunning || isFinished);

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-500 ${
        isFullScreen ? 'bg-black' : 'bg-background'
      }`}
    >
      {/* Navigation / Header */}
      <header
        inert={isHeaderHidden}
        aria-hidden={isHeaderHidden || undefined}
        onPointerEnter={cancelHide}
        onPointerLeave={isFullScreen ? scheduleHide : undefined}
        onFocus={cancelHide}
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 p-4 transition-all duration-300 md:p-6 ${
          isHeaderHidden ? 'pointer-events-none -translate-y-4 opacity-0' : 'translate-y-0 opacity-100'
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
            aria-label="Часы"
            aria-pressed={view === ViewMode.CLOCK}
            title="Часы (1)"
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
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
            aria-label="Таймер"
            aria-pressed={view === ViewMode.TIMER}
            title="Таймер (2)"
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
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
        {isFullscreenSupported ? (
          <button
            type="button"
            onClick={toggleFullScreen}
            aria-label={isFullScreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
            title={isFullScreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим (F)'}
            className="min-h-11 min-w-11 rounded-full border border-slate-700/30 bg-surface/50 p-3 text-slate-400 transition-all hover:border-slate-500 hover:bg-surface hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {isFullScreen ? (
              <Minimize size={20} aria-hidden="true" />
            ) : (
              <Maximize size={20} aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className="h-11 w-11" aria-hidden="true" />
        )}
      </header>

      {/* Индикатор работающего таймера на вкладке часов */}
      {showTimerBadge && (
        <button
          type="button"
          onClick={() => setView(ViewMode.TIMER)}
          aria-label={
            isFinished
              ? 'Таймер: время вышло. Открыть таймер'
              : `Таймер: осталось ${formatTime(remaining)}. Открыть таймер`
          }
          title="Открыть таймер"
          className={`fixed right-4 top-[5.5rem] z-40 flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 md:right-6 md:top-[6.5rem] ${
            isFinished
              ? 'border-rose-500/50 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 focus-visible:ring-rose-400'
              : 'border-slate-700/50 bg-surface/80 text-slate-300 hover:border-slate-500 hover:text-white focus-visible:ring-blue-400'
          }`}
        >
          <TimerIcon size={16} aria-hidden="true" />
          <span className="font-mono tabular-nums">
            {isFinished ? 'Вышло' : formatTime(remaining)}
          </span>
        </button>
      )}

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
            <Timer
              isFullScreen={isFullScreen}
              timer={timer}
              isActiveView={view === ViewMode.TIMER}
            />
          </div>
        </div>
      </main>

      {/* Footer - Minimalist info */}
      {!isFullScreen && (
        <footer className="p-4 text-center text-xs tracking-wider text-slate-400">
          ФОКУС И ПРОСТОТА
        </footer>
      )}

      {/* Озвучивание завершения таймера, в том числе с вкладки часов */}
      <div className="sr-only" role="status" aria-live="assertive">
        {isFinished ? 'Время вышло' : ''}
      </div>
    </div>
  );
};

export default App;

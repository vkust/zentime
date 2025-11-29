import React, { useState, useEffect } from 'react';
import { ViewMode } from './types';
import { Clock } from './components/Clock';
import { Timer } from './components/Timer';
import { Maximize, Minimize, Clock as ClockIcon, Timer as TimerIcon } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.CLOCK);
  const [isFullScreen, setIsFullScreen] = useState(false);

  useEffect(() => {
    const handleFullScreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.error("Error attempting to enable full-screen mode:", err);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isFullScreen ? 'bg-black' : 'bg-background'}`}>
      
      {/* Navigation / Header - Hidden in fullscreen unless hovered (or if using touch logic, could be always hidden) */}
      <header className={`
        fixed top-0 left-0 right-0 p-6 flex justify-between items-center z-50 
        transition-all duration-300
        ${isFullScreen ? 'opacity-0 hover:opacity-100 -translate-y-4 hover:translate-y-0' : 'opacity-100 bg-transparent'}
      `}>
        {/* Logo / Title */}
        <div className="flex items-center gap-2 text-slate-300 font-bold tracking-wider text-xl select-none">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
          ZenTime
        </div>

        {/* View Switcher */}
        <nav className="flex bg-surface/80 backdrop-blur-md rounded-full p-1 border border-slate-700/50">
          <button
            onClick={() => setView(ViewMode.CLOCK)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
              ${view === ViewMode.CLOCK ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}
            `}
          >
            <ClockIcon size={16} />
            <span className="hidden md:inline">Часы</span>
          </button>
          <button
            onClick={() => setView(ViewMode.TIMER)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
              ${view === ViewMode.TIMER ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}
            `}
          >
            <TimerIcon size={16} />
            <span className="hidden md:inline">Таймер</span>
          </button>
        </nav>

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullScreen}
          className="p-3 text-slate-400 hover:text-white bg-surface/50 hover:bg-surface rounded-full transition-all border border-slate-700/30 hover:border-slate-500"
          title={isFullScreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        >
          {isFullScreen ? <Minimize size={20} /> : <Maximize size={20} />}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow flex items-center justify-center relative overflow-hidden">
        {/* Background Ambient Glows */}
        {!isFullScreen && (
           <>
             <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen"></div>
             <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen"></div>
           </>
        )}

        <div className="z-10 w-full px-4">
          {view === ViewMode.CLOCK ? (
            <Clock isFullScreen={isFullScreen} />
          ) : (
            <Timer isFullScreen={isFullScreen} />
          )}
        </div>
      </main>

      {/* Footer - Minimalist info */}
      {!isFullScreen && (
        <footer className="p-4 text-center text-slate-600 text-xs tracking-wider">
          SIMPLE & FOCUS
        </footer>
      )}
    </div>
  );
};

export default App;
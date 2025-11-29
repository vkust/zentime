import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Edit2, Check, X } from 'lucide-react';
import { Button } from './Button';
import { TimeDisplayProps } from '../types';

export const Timer: React.FC<TimeDisplayProps> = ({ isFullScreen }) => {
  const [timeLeft, setTimeLeft] = useState(300);
  const [initialTime, setInitialTime] = useState(300);
  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Edit mode states
  const [editMinutes, setEditMinutes] = useState("05");
  const [editSeconds, setEditSeconds] = useState("00");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const RADIUS = 120;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  // Sound notification
  const playAlarm = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      // Double beep
      const now = ctx.currentTime;
      
      osc.type = 'sine';
      // First beep
      osc.frequency.setValueAtTime(880, now); 
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      
      // Second beep
      osc.frequency.setValueAtTime(880, now + 0.4); 
      gain.gain.setValueAtTime(0.1, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc.start(now);
      osc.stop(now + 0.8);
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  };

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      // Timer finished just now
      setIsActive(false);
      setIsFinished(true);
      playAlarm();
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, timeLeft]);

  const toggleTimer = () => {
    if (isFinished) {
        resetTimer();
        return;
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsFinished(false);
    setTimeLeft(initialTime);
  };

  const adjustTime = (amount: number) => {
    if (isActive) return;
    const newTime = Math.max(0, timeLeft + amount);
    setTimeLeft(newTime);
    setInitialTime(newTime);
    setIsFinished(false);
  };

  const startEditing = () => {
    if (isActive) return;
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    setEditMinutes(m.toString().padStart(2, '0'));
    setEditSeconds(s.toString().padStart(2, '0'));
    setIsEditing(true);
  };

  const saveEdit = () => {
    const m = parseInt(editMinutes) || 0;
    const s = parseInt(editSeconds) || 0;
    const totalSeconds = (m * 60) + s;
    setInitialTime(totalSeconds);
    setTimeLeft(totalSeconds);
    setIsEditing(false);
    setIsFinished(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Progress calculation for SVG circle
  const progress = isFinished ? 0 : initialTime === 0 ? 0 : timeLeft / initialTime;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Timer Visualization */}
      <div className="relative mb-8 md:mb-12">
        {/* Background Circle */}
        <svg 
            className={`transform -rotate-90 transition-all duration-500 ${isFullScreen ? 'w-[50vh] h-[50vh]' : 'w-72 h-72 md:w-96 md:h-96'}`} 
            viewBox="0 0 260 260"
        >
          <circle
            cx="130"
            cy="130"
            r={RADIUS}
            stroke="#1e293b"
            strokeWidth="8"
            fill="transparent"
          />
          {/* Progress Circle */}
          <circle
            cx="130"
            cy="130"
            r={RADIUS}
            stroke={isFinished ? "#f43f5e" : "#3b82f6"}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className={`transition-all duration-1000 ease-linear ${isActive ? '' : 'transition-colors'}`}
          />
        </svg>

        {/* Digital Time Overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
          {isFinished ? (
            <div className="text-center animate-bounce duration-1000">
              <span className={`${isFullScreen ? 'text-[6vh]' : 'text-4xl md:text-5xl'} font-bold text-rose-500 block mb-2`}>
                Время
              </span>
              <span className={`${isFullScreen ? 'text-[6vh]' : 'text-4xl md:text-5xl'} font-bold text-rose-500 block`}>
                вышло
              </span>
            </div>
          ) : isEditing ? (
            <div className="flex items-center gap-2">
              <input 
                type="number" 
                value={editMinutes}
                onChange={(e) => setEditMinutes(e.target.value.slice(0, 3))}
                className={`${isFullScreen ? 'text-[10vh] w-[20vh]' : 'text-6xl md:text-8xl w-32 md:w-40'} bg-transparent border-b-2 border-blue-500 text-center font-mono focus:outline-none text-white`}
                autoFocus
              />
              <span className={`${isFullScreen ? 'text-[10vh]' : 'text-6xl md:text-8xl'} text-slate-500 pb-4`}>:</span>
              <input 
                type="number" 
                value={editSeconds}
                onChange={(e) => setEditSeconds(e.target.value.slice(0, 2))}
                className={`${isFullScreen ? 'text-[10vh] w-[20vh]' : 'text-6xl md:text-8xl w-32 md:w-40'} bg-transparent border-b-2 border-blue-500 text-center font-mono focus:outline-none text-white`}
              />
            </div>
          ) : (
            <div 
              onClick={startEditing}
              className={`group relative cursor-pointer ${isFullScreen ? 'text-[12vh]' : 'text-6xl md:text-8xl'} font-mono font-bold text-white transition-transform active:scale-95`}
            >
              {formatTime(timeLeft)}
              {!isActive && (
                <Edit2 className="absolute -right-8 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className={`flex flex-col gap-6 items-center z-10 ${isFullScreen && !isEditing ? 'opacity-20 hover:opacity-100 transition-opacity duration-300' : ''}`}>
        
        {isEditing ? (
           <div className="flex gap-4">
             <Button onClick={saveEdit} variant="primary" className="bg-green-600 hover:bg-green-500 shadow-green-900/20">
               <Check size={24} /> <span className="hidden md:inline">Сохранить</span>
             </Button>
             <Button onClick={cancelEdit} variant="secondary">
               <X size={24} /> <span className="hidden md:inline">Отмена</span>
             </Button>
           </div>
        ) : (
          <>
            {/* Time Adjustments (Only when paused) */}
            {!isActive && !isFinished && (
              <div className="flex gap-3 mb-2">
                <Button variant="secondary" onClick={() => adjustTime(-60)} className="px-4 py-2 text-sm">
                   -1m
                </Button>
                <Button variant="secondary" onClick={() => adjustTime(-10)} className="px-4 py-2 text-sm">
                   -10s
                </Button>
                <Button variant="secondary" onClick={() => adjustTime(10)} className="px-4 py-2 text-sm">
                   +10s
                </Button>
                 <Button variant="secondary" onClick={() => adjustTime(60)} className="px-4 py-2 text-sm">
                   +1m
                </Button>
              </div>
            )}

            {/* Main Actions */}
            <div className="flex gap-4">
              <Button 
                onClick={toggleTimer} 
                variant={isActive ? "secondary" : isFinished ? "ghost" : "primary"}
                className={isActive ? "" : "pl-8 pr-8"}
              >
                 {isActive ? <Pause size={28} /> : <Play size={28} fill="currentColor" />}
                 <span className="sr-only">{isActive ? "Pause" : "Start"}</span>
              </Button>

              <Button 
                onClick={resetTimer} 
                variant="danger"
                disabled={isActive && !isFinished}
                title="Сброс"
              >
                <RotateCcw size={28} />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
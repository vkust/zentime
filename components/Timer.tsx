import React, { useEffect, useState } from 'react';
import { Check, Edit2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { Button } from './Button';
import { useTimer } from '../hooks/useTimer';
import { playAlarm, prepareAlarm } from '../utils/alarm';
import { TimeDisplayProps } from '../types';

const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const clampInput = (value: string, maxLength: number): string =>
  value.replace(/\D/g, '').slice(0, maxLength);

export const Timer: React.FC<TimeDisplayProps> = ({ isFullScreen }) => {
  const { duration, remaining, isRunning, isFinished, toggle, reset, adjust, changeDuration } =
    useTimer();

  const [isEditing, setIsEditing] = useState(false);
  const [editMinutes, setEditMinutes] = useState('05');
  const [editSeconds, setEditSeconds] = useState('00');

  useEffect(() => {
    if (!isFinished) return;

    playAlarm();

    const previousTitle = document.title;
    document.title = 'Время вышло — ZenTime';

    return () => {
      document.title = previousTitle;
    };
  }, [isFinished]);

  const startEditing = () => {
    if (isRunning) return;

    setEditMinutes(Math.floor(remaining / 60).toString().padStart(2, '0'));
    setEditSeconds((remaining % 60).toString().padStart(2, '0'));
    setIsEditing(true);
  };

  const editTotalSeconds = (parseInt(editMinutes, 10) || 0) * 60 + (parseInt(editSeconds, 10) || 0);

  const saveEdit = () => {
    if (editTotalSeconds <= 0) return;

    changeDuration(editTotalSeconds);
    setIsEditing(false);
  };

  const handleEditKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') saveEdit();
    if (event.key === 'Escape') setIsEditing(false);
  };

  const handleToggle = () => {
    prepareAlarm();
    toggle();
  };

  const progress = isFinished || duration === 0 ? 0 : remaining / duration;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div
      className={`mx-auto flex w-full flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500 ${
        isFullScreen ? 'max-w-none' : 'max-w-4xl'
      }`}
    >
      {/* Timer Visualization */}
      <div className="relative mb-8 md:mb-12">
        {/* Background Circle */}
        <svg
          className={`-rotate-90 transform transition-all duration-500 ${
            isFullScreen
              ? 'h-[min(50vh,90vw)] w-[min(50vh,90vw)]'
              : 'h-72 w-72 max-w-full md:h-96 md:w-96'
          }`}
          viewBox="0 0 260 260"
          aria-hidden="true"
        >
          <circle cx="130" cy="130" r={RADIUS} stroke="#1e293b" strokeWidth="8" fill="transparent" />
          {/* Progress Circle */}
          <circle
            cx="130"
            cy="130"
            r={RADIUS}
            stroke={isFinished ? '#f43f5e' : '#3b82f6'}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-linear"
          />
        </svg>

        {/* Digital Time Overlay */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
          {isFinished ? (
            <div role="status" className="text-center animate-bounce duration-1000">
              <span
                className={`${
                  isFullScreen ? 'text-[6vh]' : 'text-4xl md:text-5xl'
                } mb-2 block font-bold text-rose-500`}
              >
                Время
              </span>
              <span
                className={`${
                  isFullScreen ? 'text-[6vh]' : 'text-4xl md:text-5xl'
                } block font-bold text-rose-500`}
              >
                вышло
              </span>
            </div>
          ) : isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                aria-label="Минуты"
                value={editMinutes}
                onChange={(event) => setEditMinutes(clampInput(event.target.value, 2))}
                onFocus={(event) => event.currentTarget.select()}
                onMouseUp={(event) => event.currentTarget.select()}
                onKeyDown={handleEditKeyDown}
                autoFocus
                className={`${
                  isFullScreen ? 'w-[20vh] text-[10vh]' : 'w-32 text-6xl md:w-40 md:text-8xl'
                } border-b-2 border-blue-500 bg-transparent text-center font-mono text-white focus:outline-none`}
              />
              <span
                className={`${
                  isFullScreen ? 'text-[10vh]' : 'text-6xl md:text-8xl'
                } pb-4 text-slate-500`}
              >
                :
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                aria-label="Секунды"
                value={editSeconds}
                onChange={(event) => setEditSeconds(clampInput(event.target.value, 2))}
                onFocus={(event) => event.currentTarget.select()}
                onMouseUp={(event) => event.currentTarget.select()}
                onKeyDown={handleEditKeyDown}
                className={`${
                  isFullScreen ? 'w-[20vh] text-[10vh]' : 'w-32 text-6xl md:w-40 md:text-8xl'
                } border-b-2 border-blue-500 bg-transparent text-center font-mono text-white focus:outline-none`}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={startEditing}
              disabled={isRunning}
              title="Изменить время"
              aria-label={`Изменить время таймера, сейчас ${formatTime(remaining)}`}
              className={`group relative rounded-2xl px-2 font-mono font-bold text-white transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-95 disabled:cursor-default ${
                isFullScreen ? 'text-[12vh]' : 'text-6xl md:text-8xl'
              }`}
            >
              {formatTime(remaining)}
              {!isRunning && (
                <Edit2
                  aria-hidden="true"
                  className="absolute -right-8 top-1/2 h-6 w-6 -translate-y-1/2 text-slate-600 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Controls */}
      <div
        className={`z-10 flex flex-col items-center gap-6 transition-opacity duration-300 ${
          isFullScreen && !isEditing ? 'opacity-30 hover:opacity-100 focus-within:opacity-100' : ''
        }`}
      >
        {isEditing ? (
          <div className="flex gap-4">
            <Button
              onClick={saveEdit}
              variant="primary"
              disabled={editTotalSeconds <= 0}
              title={editTotalSeconds <= 0 ? 'Время должно быть больше нуля' : 'Сохранить'}
              className="bg-green-600 shadow-green-900/20 hover:bg-green-500"
            >
              <Check size={24} aria-hidden="true" /> <span className="hidden md:inline">Сохранить</span>
            </Button>
            <Button onClick={() => setIsEditing(false)} variant="secondary">
              <X size={24} aria-hidden="true" /> <span className="hidden md:inline">Отмена</span>
            </Button>
          </div>
        ) : (
          <>
            {/* Time Adjustments (Only when paused) */}
            {!isRunning && !isFinished && (
              <div className="mb-2 flex gap-2 md:gap-3">
                <Button
                  variant="secondary"
                  onClick={() => adjust(-60)}
                  disabled={remaining <= 0}
                  className="px-3 py-2 text-sm md:px-4"
                  aria-label="Минус одна минута"
                >
                  −1м
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => adjust(-10)}
                  disabled={remaining <= 0}
                  className="px-3 py-2 text-sm md:px-4"
                  aria-label="Минус десять секунд"
                >
                  −10с
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => adjust(10)}
                  className="px-3 py-2 text-sm md:px-4"
                  aria-label="Плюс десять секунд"
                >
                  +10с
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => adjust(60)}
                  className="px-3 py-2 text-sm md:px-4"
                  aria-label="Плюс одна минута"
                >
                  +1м
                </Button>
              </div>
            )}

            {/* Main Actions */}
            <div className="flex gap-4">
              <Button
                onClick={handleToggle}
                variant={isRunning ? 'secondary' : 'primary'}
                className={isRunning ? '' : 'pl-8 pr-8'}
                aria-label={
                  isRunning ? 'Поставить на паузу' : isFinished ? 'Запустить заново' : 'Запустить'
                }
              >
                {isRunning ? (
                  <Pause size={28} aria-hidden="true" />
                ) : (
                  <Play size={28} fill="currentColor" aria-hidden="true" />
                )}
              </Button>

              <Button
                onClick={reset}
                variant="danger"
                disabled={isRunning && !isFinished}
                title="Сброс"
                aria-label="Сбросить таймер"
              >
                <RotateCcw size={28} aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

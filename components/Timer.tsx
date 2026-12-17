import React, { useEffect, useRef, useState } from 'react';
import { Check, Edit2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { Button } from './Button';
import { TimePicker } from './TimePicker';
import { type TimerApi } from '../hooks/useTimer';
import { playAlarm, prepareAlarm } from '../utils/alarm';
import { formatTime } from '../utils/time';
import { TimeDisplayProps } from '../types';

const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ALARM_REPEAT_INTERVAL_MS = 4000;
const ALARM_REPEAT_COUNT = 3;

interface TimerProps extends TimeDisplayProps {
  timer: TimerApi;
  isActiveView: boolean;
}

export const Timer: React.FC<TimerProps> = ({ isFullScreen, timer, isActiveView }) => {
  const { duration, remaining, isRunning, isFinished, toggle, reset, adjust, changeDuration } = timer;

  const [isEditing, setIsEditing] = useState(false);
  const [editMinutes, setEditMinutes] = useState(5);
  const [editSeconds, setEditSeconds] = useState(0);

  const wasFinishedRef = useRef(isFinished);

  // Сигнал звучит только в момент перехода «идёт → время вышло»,
  // а не при восстановлении уже завершённого таймера после перезагрузки.
  useEffect(() => {
    const wasFinished = wasFinishedRef.current;
    wasFinishedRef.current = isFinished;
    if (!isFinished || wasFinished) return;

    const notify = () => {
      playAlarm();
      if (typeof navigator.vibrate === 'function') {
        navigator.vibrate([200, 100, 200]);
      }
    };

    notify();

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('ZenTime', { body: 'Время вышло' });
      } catch {
        // Уведомление не является критичным — сигнал уже подан.
      }
    }

    let repeats = 1;
    const intervalId = window.setInterval(() => {
      notify();
      repeats += 1;
      if (repeats >= ALARM_REPEAT_COUNT) {
        window.clearInterval(intervalId);
      }
    }, ALARM_REPEAT_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isFinished]);

  const startEditing = () => {
    if (isRunning) return;

    setEditMinutes(Math.floor(remaining / 60));
    setEditSeconds(remaining % 60);
    setIsEditing(true);
  };

  const editTotalSeconds = editMinutes * 60 + editSeconds;

  const saveEdit = () => {
    if (editTotalSeconds <= 0) return;

    changeDuration(editTotalSeconds);
    setIsEditing(false);
  };

  const handleEditKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter') return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) return;
    event.preventDefault();
    saveEdit();
  };

  const handlePickerChange = ({ minutes, seconds }: { minutes: number; seconds: number }) => {
    setEditMinutes(minutes);
    setEditSeconds(seconds);
  };

  const handleToggle = () => {
    prepareAlarm();
    toggle();
  };

  const isZeroState = !isRunning && !isFinished && remaining <= 0;

  const handleMainAction = () => {
    // В состоянии 00:00 запускать нечего — открываем редактирование,
    // чтобы кнопка не была «мёртвой».
    if (isZeroState) {
      startEditing();
      return;
    }
    handleToggle();
  };

  // Горячие клавиши таймера: Space — старт/пауза, R — сброс, E — редактирование,
  // Escape — отмена редактирования.
  useEffect(() => {
    if (!isActiveView) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === 'Escape' && isEditing) {
        event.preventDefault();
        setIsEditing(false);
        return;
      }

      if (isEditing) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

      if (event.code === 'Space') {
        if (target?.closest('button, a')) return;
        event.preventDefault();
        handleMainAction();
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        reset();
      } else if (key === 'e') {
        event.preventDefault();
        startEditing();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const progress = isFinished || duration === 0 ? 0 : remaining / duration;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div
      className={`mx-auto flex w-full flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500 ${
        isFullScreen ? 'max-w-none' : 'max-w-4xl'
      }`}
    >
      <h1 className="sr-only">Таймер</h1>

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
            <div className="text-center animate-bounce duration-1000">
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
            <div className="flex flex-col items-center" onKeyDown={handleEditKeyDown}>
              <TimePicker
                minutes={Math.min(editMinutes, 99)}
                seconds={Math.min(editSeconds, 59)}
                onChange={handlePickerChange}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={startEditing}
              disabled={isRunning}
              title="Изменить время (E)"
              aria-label={`Изменить время таймера, сейчас ${formatTime(remaining)}`}
              className={`group relative rounded-2xl px-2 font-mono font-bold text-white transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-95 disabled:cursor-default ${
                isFullScreen ? 'text-[12vh]' : 'text-6xl md:text-8xl'
              }`}
            >
              {formatTime(remaining)}
              {!isRunning && (
                <Edit2
                  aria-hidden="true"
                  className="absolute -right-8 top-1/2 h-6 w-6 -translate-y-1/2 text-slate-400 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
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
              variant="success"
              disabled={editTotalSeconds <= 0}
              title={editTotalSeconds <= 0 ? 'Время должно быть больше нуля' : 'Сохранить'}
              aria-label="Сохранить"
            >
              <Check size={24} aria-hidden="true" /> <span className="hidden md:inline">Сохранить</span>
            </Button>
            <Button onClick={() => setIsEditing(false)} variant="secondary" aria-label="Отмена" title="Отмена">
              <X size={24} aria-hidden="true" /> <span className="hidden md:inline">Отмена</span>
            </Button>
          </div>
        ) : (
          <>
            {/* Time Adjustments (Only when paused) */}
            {!isRunning && !isFinished && (
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => adjust(-60)}
                  disabled={remaining <= 0}
                  aria-label="−1м — минус одна минута"
                >
                  −1м
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => adjust(-10)}
                  disabled={remaining <= 0}
                  aria-label="−10с — минус десять секунд"
                >
                  −10с
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => adjust(10)}
                  aria-label="+10с — плюс десять секунд"
                >
                  +10с
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => adjust(60)}
                  aria-label="+1м — плюс одна минута"
                >
                  +1м
                </Button>
              </div>
            )}

            {/* Main Actions */}
            <div className="flex gap-4">
              <Button
                onClick={handleMainAction}
                variant={isRunning ? 'secondary' : 'primary'}
                size="lg"
                title={
                  isRunning
                    ? 'Пауза (Space)'
                    : isFinished
                      ? 'Запустить заново (Space)'
                      : isZeroState
                        ? 'Задать время (E)'
                        : 'Запустить (Space)'
                }
                aria-label={
                  isRunning
                    ? 'Поставить на паузу'
                    : isFinished
                      ? 'Запустить заново'
                      : isZeroState
                        ? 'Задать время'
                        : 'Запустить'
                }
              >
                {isRunning ? (
                  <Pause size={28} aria-hidden="true" />
                ) : isZeroState ? (
                  <Edit2 size={28} aria-hidden="true" />
                ) : (
                  <Play size={28} fill="currentColor" aria-hidden="true" />
                )}
              </Button>

              <Button
                onClick={reset}
                variant="danger"
                title="Сброс (R)"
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

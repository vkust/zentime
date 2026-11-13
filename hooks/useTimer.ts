import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 99 * 60 + 59;
const TICK_INTERVAL_MS = 250;

const clampSeconds = (value: number): number => Math.min(Math.max(0, Math.floor(value)), MAX_SECONDS);

export interface TimerApi {
  /** Полная длительность текущего отсчёта в секундах. */
  duration: number;
  /** Сколько секунд осталось. */
  remaining: number;
  isRunning: boolean;
  isFinished: boolean;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  /** Изменяет длительность на лету (доступно только на паузе). */
  adjust: (deltaSeconds: number) => void;
  /** Задаёт новую длительность и сбрасывает отсчёт. */
  changeDuration: (seconds: number) => void;
}

/**
 * Таймер, привязанный к абсолютному дедлайну.
 * Благодаря этому отсчёт не «плывёт» от троттлинга таймеров браузера
 * и корректно догоняет реальное время после возврата на вкладку.
 */
export const useTimer = (initialSeconds = 300): TimerApi => {
  const [duration, setDuration] = useState(() => clampSeconds(initialSeconds));
  const [remaining, setRemaining] = useState(() => clampSeconds(initialSeconds));
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const endAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      const endAt = endAtRef.current;
      if (endAt === null) return;

      const secondsLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(secondsLeft);

      if (secondsLeft === 0) {
        endAtRef.current = null;
        setIsRunning(false);
        setIsFinished(true);
      }
    };

    tick();
    const intervalId = window.setInterval(tick, TICK_INTERVAL_MS);
    const handleVisibilityChange = () => {
      if (!document.hidden) tick();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRunning]);

  const begin = useCallback((seconds: number) => {
    const safeSeconds = clampSeconds(seconds);
    if (safeSeconds <= 0) return;

    endAtRef.current = Date.now() + safeSeconds * 1000;
    setRemaining(safeSeconds);
    setIsFinished(false);
    setIsRunning(true);
  }, []);

  const start = useCallback(() => {
    if (isFinished) {
      begin(duration);
      return;
    }
    begin(remaining);
  }, [begin, duration, isFinished, remaining]);

  const pause = useCallback(() => {
    const endAt = endAtRef.current;
    if (endAt !== null) {
      setRemaining(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    }
    endAtRef.current = null;
    setIsRunning(false);
  }, []);

  const toggle = useCallback(() => {
    if (isRunning) {
      pause();
    } else {
      start();
    }
  }, [isRunning, pause, start]);

  const reset = useCallback(() => {
    endAtRef.current = null;
    setIsRunning(false);
    setIsFinished(false);
    setRemaining(duration);
  }, [duration]);

  const adjust = useCallback(
    (deltaSeconds: number) => {
      if (isRunning) return;

      const nextValue = clampSeconds(remaining + deltaSeconds);
      setRemaining(nextValue);
      setDuration(nextValue);
      setIsFinished(false);
    },
    [isRunning, remaining],
  );

  const changeDuration = useCallback((seconds: number) => {
    const nextValue = clampSeconds(seconds);
    endAtRef.current = null;
    setIsRunning(false);
    setIsFinished(false);
    setDuration(nextValue);
    setRemaining(nextValue);
  }, []);

  return {
    duration,
    remaining,
    isRunning,
    isFinished,
    start,
    pause,
    toggle,
    reset,
    adjust,
    changeDuration,
  };
};

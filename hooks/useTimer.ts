import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 99 * 60 + 59;
const TICK_INTERVAL_MS = 250;
const STORAGE_KEY = 'zentime:timer';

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

interface TimerSnapshot {
  duration: number;
  remaining: number;
  isRunning: boolean;
  isFinished: boolean;
  endAt: number | null;
}

const createInitialSnapshot = (initialSeconds: number): TimerSnapshot => ({
  duration: clampSeconds(initialSeconds),
  remaining: clampSeconds(initialSeconds),
  isRunning: false,
  isFinished: false,
  endAt: null,
});

/**
 * Восстанавливает состояние таймера из localStorage.
 * Если таймер шёл — оставшееся время пересчитывается по абсолютному дедлайну.
 */
const loadSnapshot = (initialSeconds: number): TimerSnapshot => {
  const fallback = createInitialSnapshot(initialSeconds);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<TimerSnapshot>;
    if (typeof parsed.duration !== 'number' || !Number.isFinite(parsed.duration)) return fallback;

    const duration = clampSeconds(parsed.duration);

    if (parsed.isRunning && typeof parsed.endAt === 'number' && Number.isFinite(parsed.endAt)) {
      const remaining = Math.max(0, Math.ceil((parsed.endAt - Date.now()) / 1000));
      if (remaining > 0) {
        return {
          duration,
          remaining: clampSeconds(remaining),
          isRunning: true,
          isFinished: false,
          endAt: parsed.endAt,
        };
      }
      return { duration, remaining: 0, isRunning: false, isFinished: true, endAt: null };
    }

    const remaining = clampSeconds(
      typeof parsed.remaining === 'number' && Number.isFinite(parsed.remaining)
        ? parsed.remaining
        : duration,
    );

    return {
      duration,
      remaining,
      isRunning: false,
      isFinished: Boolean(parsed.isFinished) && remaining === 0,
      endAt: null,
    };
  } catch {
    return fallback;
  }
};

/**
 * Таймер, привязанный к абсолютному дедлайну.
 * Благодаря этому отсчёт не «плывёт» от троттлинга таймеров браузера
 * и корректно догоняет реальное время после возврата на вкладку.
 * Состояние сохраняется в localStorage и переживает перезагрузку страницы.
 */
export const useTimer = (initialSeconds = 300): TimerApi => {
  const [initial] = useState(() => loadSnapshot(initialSeconds));
  const [duration, setDuration] = useState(initial.duration);
  const [remaining, setRemaining] = useState(initial.remaining);
  const [isRunning, setIsRunning] = useState(initial.isRunning);
  const [isFinished, setIsFinished] = useState(initial.isFinished);
  const endAtRef = useRef<number | null>(initial.endAt);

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

  // Сохранение состояния: перезагрузка страницы не сбрасывает таймер.
  useEffect(() => {
    try {
      const snapshot: TimerSnapshot = {
        duration,
        remaining,
        isRunning,
        isFinished,
        endAt: endAtRef.current,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Приватный режим или переполненное хранилище — просто не сохраняем.
    }
  }, [duration, remaining, isRunning, isFinished]);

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

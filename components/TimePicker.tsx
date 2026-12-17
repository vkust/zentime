import React, { useEffect, useRef } from 'react';

const ITEM_HEIGHT = 48;
const VISIBLE_ITEMS = 3;
const COLUMN_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const WHEEL_STEP_THRESHOLD = 30;

interface TimePickerProps {
  minutes: number;
  seconds: number;
  onChange: (next: { minutes: number; seconds: number }) => void;
}

interface WheelColumnProps {
  name: 'minutes' | 'seconds';
  label: string;
  max: number;
  value: number;
  autoFocus?: boolean;
  onChange: (value: number) => void;
}

const pad = (value: number): string => value.toString().padStart(2, '0');

const normalizeWheelDelta = (event: WheelEvent): number => {
  if (event.deltaMode === 1) return event.deltaY * 16; // строки
  if (event.deltaMode === 2) return event.deltaY * ITEM_HEIGHT; // страницы
  return event.deltaY; // пиксели
};

const WheelColumn: React.FC<WheelColumnProps> = ({
  name,
  label,
  max,
  value,
  autoFocus = false,
  onChange,
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  valueRef.current = value;
  onChangeRef.current = onChange;

  // При открытии прокручиваем колонку к текущему значению без анимации.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    list.scrollTop = valueRef.current * ITEM_HEIGHT;
    if (autoFocus) list.focus({ preventScroll: true });

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [autoFocus]);

  const scrollToValue = (next: number) => {
    const list = listRef.current;
    valueRef.current = next;
    if (list) list.scrollTop = next * ITEM_HEIGHT;
    onChangeRef.current(next);
  };

  const handleScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const list = listRef.current;
      if (!list) return;

      const index = Math.min(max, Math.max(0, Math.round(list.scrollTop / ITEM_HEIGHT)));
      if (index !== valueRef.current) onChangeRef.current(index);
    });
  };

  // Прокрутка колесом мыши / трекпадом: один щелчок колеса — один шаг.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    let accumulated = 0;

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;

      const delta = normalizeWheelDelta(event);
      if (delta === 0) return;

      event.preventDefault();

      let step = 0;
      if (Math.abs(delta) >= WHEEL_STEP_THRESHOLD) {
        step = Math.sign(delta);
        accumulated = 0;
      } else {
        accumulated += delta;
        if (Math.abs(accumulated) >= WHEEL_STEP_THRESHOLD) {
          step = Math.sign(accumulated);
          accumulated = 0;
        }
      }

      if (step === 0) return;

      const current = valueRef.current;
      const next = Math.min(max, Math.max(0, current + step));
      if (next !== current) scrollToValue(next);
    };

    list.addEventListener('wheel', handleWheel, { passive: false });
    return () => list.removeEventListener('wheel', handleWheel);
  }, [max]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;

    if (event.key === 'ArrowUp') next = Math.max(0, value - 1);
    else if (event.key === 'ArrowDown') next = Math.min(max, value + 1);
    else if (event.key === 'PageUp') next = Math.max(0, value - 10);
    else if (event.key === 'PageDown') next = Math.min(max, value + 10);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = max;

    if (next === null) return;

    event.preventDefault();
    event.stopPropagation();
    if (next !== value) scrollToValue(next);
  };

  const items: number[] = [];
  for (let item = 0; item <= max; item += 1) items.push(item);

  return (
    <div className="flex flex-col items-center">
      <span className="mb-1 text-xs uppercase tracking-widest text-slate-400">{label}</span>
      <div className="relative w-24 sm:w-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-12 -translate-y-1/2 rounded-xl border border-blue-500/50 bg-blue-500/10"
        />
        <div
          ref={listRef}
          role="listbox"
          aria-label={label}
          aria-activedescendant={`timer-wheel-${name}-${value}`}
          tabIndex={0}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          className="relative z-20 snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          style={{ height: COLUMN_HEIGHT, touchAction: 'pan-y' }}
        >
          <div aria-hidden="true" style={{ height: ITEM_HEIGHT }} />
          {items.map((item) => (
            <div
              key={item}
              id={`timer-wheel-${name}-${item}`}
              role="option"
              aria-selected={item === value}
              onClick={() => {
                if (item !== value) scrollToValue(item);
              }}
              className={`flex cursor-pointer select-none snap-center items-center justify-center font-mono transition-colors ${
                item === value ? 'text-4xl font-bold text-white' : 'text-2xl text-slate-500'
              }`}
              style={{ height: ITEM_HEIGHT }}
            >
              {pad(item)}
            </div>
          ))}
          <div aria-hidden="true" style={{ height: ITEM_HEIGHT }} />
        </div>
      </div>
    </div>
  );
};

export const TimePicker: React.FC<TimePickerProps> = ({ minutes, seconds, onChange }) => (
  <div className="flex items-start justify-center gap-4">
    <WheelColumn
      name="minutes"
      label="Минуты"
      max={99}
      value={minutes}
      autoFocus
      onChange={(next) => onChange({ minutes: next, seconds })}
    />
    <div className="pt-9 font-mono text-4xl text-slate-500" aria-hidden="true">
      :
    </div>
    <WheelColumn
      name="seconds"
      label="Секунды"
      max={59}
      value={seconds}
      onChange={(next) => onChange({ minutes, seconds: next })}
    />
  </div>
);

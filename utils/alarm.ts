type AudioContextConstructor = typeof AudioContext;

let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  const legacyWindow = window as Window & { webkitAudioContext?: AudioContextConstructor };
  const AudioContextClass: AudioContextConstructor | undefined =
    window.AudioContext ?? legacyWindow.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    try {
      audioContext = new AudioContextClass();
    } catch {
      return null;
    }
  }

  return audioContext;
};

/**
 * Разблокирует AudioContext внутри пользовательского жеста:
 * иначе браузер может запретить воспроизведение сигнала, когда таймер
 * закончится уже без активного взаимодействия со страницей.
 */
export const prepareAlarm = (): void => {
  const context = getAudioContext();
  if (context?.state === 'suspended') {
    void context.resume();
  }
};

/**
 * Короткий двойной сигнал по окончании таймера.
 * Используется один общий AudioContext, чтобы не создавать и не бросать
 * новый контекст на каждый сигнал.
 */
export const playAlarm = (): void => {
  const context = getAudioContext();
  if (!context) return;

  if (context.state === 'suspended') {
    void context.resume();
  }

  try {
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.connect(gain);
    gain.connect(context.destination);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    oscillator.start(now);
    oscillator.stop(now + 0.75);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  } catch (error) {
    console.error('Не удалось воспроизвести сигнал таймера', error);
  }
};

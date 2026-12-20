// Голосовые подсказки и звуковые сигналы.
// Звук — необязательная часть: любая его ошибка не должна останавливать зарядку.

let audio: AudioContext | undefined;
let muted = false;

/** Отключает весь звук — и голос, и сигналы — до конца работы страницы. */
export function muteSound(): void {
  muted = true;
  stopSpeech();
}

function quietly(action: () => void): void {
  try {
    action();
  } catch (e) {
    console.warn('Звук недоступен:', e);
  }
}

/**
 * Чем раньше в списке, тем предпочтительнее. Основной голос — "Google русский" (есть только в Chrome);
 * остальные — запасные для других браузеров.
 */
const VOICE_PREFERENCE = [/google/i, /premium|улучшен|enhanced|natural|neural/i, /milena|милена/i];

/** Выбирает лучший из русских голосов, установленных в системе. */
function pickVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const russian = synth.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('ru'));
  for (const pattern of VOICE_PREFERENCE) {
    const voice = russian.find((v) => pattern.test(v.name));
    if (voice) return voice;
  }
  return russian[0];
}

// Список голосов браузер подгружает не сразу: первый запрос его только заказывает.
quietly(() => window.speechSynthesis?.getVoices());

export function stopSpeech(): void {
  clearTimeout(pending);
  quietly(() => window.speechSynthesis?.cancel());
}

/** Вызывать из обработчика нажатия: браузеры разрешают звук только после действия пользователя. */
export function unlockSound(): void {
  if (muted) return;
  quietly(() => {
    if (!audio) {
      audio = new AudioContext();
      // Неслышимый постоянный тон не даёт звуковому устройству "заснуть": иначе оно включается
      // с опозданием и начало фразы пропадает.
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = 40;
      gain.gain.value = 0.0005;
      osc.connect(gain).connect(audio.destination);
      osc.start();
    }
    void audio.resume().catch(() => undefined);
  });
}

let pending: number | undefined;

/**
 * Произносит фразу. delay — задержка в миллисекундах, например чтобы фраза не накладывалась на сигнал.
 */
export function say(text: string, delay = 0): void {
  clearTimeout(pending);
  if (muted) return;
  quietly(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    // Прерывание прошлой фразы и новая фраза подряд "съедают" её начало, поэтому после отмены нужна пауза.
    const busy = synth.speaking || synth.pending;
    if (busy) synth.cancel();
    pending = window.setTimeout(
      () =>
        quietly(() => {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'ru-RU';
          const voice = pickVoice(synth);
          if (voice) u.voice = voice;
          // Высота и темп подобраны на слух под голос "Google русский".
          u.pitch = 1;
          u.rate = 1.1;
          u.volume = 1.5;
          synth.speak(u);
        }),
      Math.max(delay, busy ? 250 : 0),
    );
  });
}

export function beep(high = false): void {
  if (muted || !audio) return;
  const ctx = audio;
  quietly(() => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const length = high ? 0.45 : 0.15;
    osc.frequency.value = high ? 1320 : 880;
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + length);
  });
}

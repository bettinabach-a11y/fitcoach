/**
 * Töne (Web Audio), Sprachausgabe (Web Speech API) und Bildschirm-Wachhalten.
 * Alles optional: Fehlt eine Funktion im Browser, läuft das Training trotzdem.
 */

let ctx: AudioContext | null = null;

/** Muss durch eine Nutzeraktion (Tippen) ausgelöst werden – v. a. auf dem iPhone */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx?.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
  // iOS: Sprachausgabe mit leerer Äusserung freischalten
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    }
  } catch {
    /* ignorieren */
  }
}

export function beep(freq = 880, duration = 0.12, volume = 0.25) {
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  } catch {
    /* ignorieren */
  }
}

export const cue = {
  tick: () => beep(660, 0.08, 0.18),
  go: () => beep(990, 0.25, 0.3),
  done: () => {
    beep(880, 0.12, 0.25);
    setTimeout(() => beep(1175, 0.2, 0.25), 150);
  },
  rep: () => beep(520, 0.05, 0.08),
};

let voice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'de-CH') ?? voices.find((v) => v.lang === 'de-DE') ?? voices.find((v) => v.lang.startsWith('de')) ?? null;
}

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(text: string, opts: { interrupt?: boolean } = {}) {
  if (!speechAvailable()) return;
  try {
    if (voice === undefined || voice === null) voice = pickVoice();
    if (opts.interrupt) window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? 'de-CH';
    if (voice) u.voice = voice;
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignorieren */
  }
}

export function stopSpeech() {
  try {
    if (speechAvailable()) window.speechSynthesis.cancel();
  } catch {
    /* ignorieren */
  }
}

/** Hält den Bildschirm während des Trainings eingeschaltet */
export class ScreenWake {
  private lock: WakeLockSentinel | null = null;
  private active = false;
  private onVis = () => {
    if (this.active && document.visibilityState === 'visible') void this.acquire();
  };

  async start() {
    this.active = true;
    document.addEventListener('visibilitychange', this.onVis);
    await this.acquire();
  }

  private async acquire() {
    try {
      if ('wakeLock' in navigator) this.lock = await navigator.wakeLock.request('screen');
    } catch {
      this.lock = null;
    }
  }

  async stop() {
    this.active = false;
    document.removeEventListener('visibilitychange', this.onVis);
    try {
      await this.lock?.release();
    } catch {
      /* ignorieren */
    }
    this.lock = null;
  }
}

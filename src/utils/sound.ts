// Gentle Ghibli-inspired Web Audio API chimes (zero external assets required)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playInspectionAlert(stage: '8s' | '12s' | 'over') {
  if (stage === '8s') {
    // Gentle wooden marimba-like chime (E5)
    playTone(659.25, 0.28, 'sine', 0.09);
  } else if (stage === '12s') {
    // Double warm chime (G5 -> B5)
    playTone(783.99, 0.22, 'triangle', 0.09, 0);
    playTone(987.77, 0.28, 'triangle', 0.09, 0.14);
  } else {
    // Soft low warning (D4)
    playTone(293.66, 0.4, 'sine', 0.1);
  }
}

export function playPbChime() {
  // Pentatonic Ghibli-like celebratory arpeggio (C5 - E5 - G5 - B5 - D6)
  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
  notes.forEach((n, idx) => {
    playTone(n, 0.35, 'sine', 0.07, idx * 0.07);
  });
}

export function playMetronomeTick(accent = false) {
  playTone(accent ? 880 : 587.33, 0.06, 'triangle', accent ? 0.09 : 0.05);
}

export function speakVietnamese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'vi-VN';
    utter.rate = 1.05;
    utter.volume = 0.8;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}

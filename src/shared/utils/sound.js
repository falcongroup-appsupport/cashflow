/**
 * Audio synthesis utility using Web Audio API.
 * Uses a pure synthesized "Ascending Melody" tone with zero external audio file dependencies.
 * Other sound options have been commented out as requested.
 */

const STORAGE_KEY = "falcon_app_notification_sound";

export const SOUND_OPTIONS = [
  /*
  {
    id: "classic_bell",
    name: "Classic Brass Bell",
    description: "Traditional metallic chime with shimmering acoustic ring-out",
    duration: "1.4s",
  },
  {
    id: "crystal_chime",
    name: "Crystal Two-Tone",
    description: "Bright modern luxury chime with two harmonic notes",
    duration: "1.0s",
  },
  {
    id: "front_desk",
    name: "Front Desk Service Bell",
    description: "Crisp, resonant hotel service bell ding",
    duration: "1.5s",
  },
  {
    id: "subtle_ping",
    name: "Subtle Soft Ping",
    description: "Minimalist, gentle notification ping for quiet offices",
    duration: "0.4s",
  },
  {
    id: "warm_marimba",
    name: "Warm Acoustic Marimba",
    description: "Organic dual-note wooden mallet chime",
    duration: "0.6s",
  },
  */
  {
    id: "soft_melody",
    name: "Ascending Melody",
    description: "Three gentle ascending melodic notes",
    duration: "0.9s",
  },
  /*
  {
    id: "silent",
    name: "Mute / Silent",
    description: "Visual notifications only, no audio alert",
    duration: "0s",
  },
  */
];

/**
 * Get the currently selected sound ID from localStorage (default: "soft_melody")
 */
export function getSelectedSoundId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || "soft_melody";
  } catch {
    return "soft_melody";
  }
}

/**
 * Save the selected sound ID to localStorage
 */
export function setSelectedSoundId(soundId) {
  try {
    localStorage.setItem(STORAGE_KEY, soundId);
  } catch (err) {
    console.warn("Failed to save sound preference:", err);
  }
}

let persistentCtx = null;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!persistentCtx || persistentCtx.state === "closed") {
    persistentCtx = new AudioCtx();
  }
  return persistentCtx;
}

/**
 * Unlocks the Web Audio API and Speech Synthesis on user interaction
 */
export function unlockAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {}
}

// Global unlock listener on user interaction
if (typeof window !== "undefined") {
  const unlockEvents = ["click", "touchstart", "keydown"];
  const handleUnlock = () => {
    unlockAudio();
    unlockEvents.forEach((ev) => window.removeEventListener(ev, handleUnlock));
  };
  unlockEvents.forEach((ev) => window.addEventListener(ev, handleUnlock, { passive: true }));
}

/*
// 1. Classic Brass Bell (Commented out)
function playClassicBell(ctx) {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0.35, now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(1046.5, now);
  osc1.frequency.exponentialRampToValueAtTime(880, now + 1.2);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(2093, now);
  g2.gain.setValueAtTime(0.18, now);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

  const osc3 = ctx.createOscillator();
  const g3 = ctx.createGain();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(1567.98, now);
  g3.gain.setValueAtTime(0.12, now);
  g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

  osc1.connect(master);
  osc2.connect(g2);
  g2.connect(master);
  osc3.connect(g3);
  g3.connect(master);

  [osc1, osc2, osc3].forEach((o) => {
    o.start(now);
    o.stop(now + 1.4);
  });
}

// 2. Crystal Two-Tone Chime (Commented out)
function playCrystalChime(ctx) {
  const now = ctx.currentTime;
  const master1 = ctx.createGain();
  master1.connect(ctx.destination);
  master1.gain.setValueAtTime(0.28, now);
  master1.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(1318.5, now);
  osc1.connect(master1);
  osc1.start(now);
  osc1.stop(now + 0.4);

  const t2 = now + 0.11;
  const master2 = ctx.createGain();
  master2.connect(ctx.destination);
  master2.gain.setValueAtTime(0.0001, now);
  master2.gain.setValueAtTime(0.35, t2);
  master2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.9);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(1760, t2);
  osc2.frequency.exponentialRampToValueAtTime(1750, t2 + 0.9);

  const osc2Harmonic = ctx.createOscillator();
  const gHarm = ctx.createGain();
  osc2Harmonic.type = "triangle";
  osc2Harmonic.frequency.setValueAtTime(3520, t2);
  gHarm.gain.setValueAtTime(0.12, t2);
  gHarm.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.5);

  osc2.connect(master2);
  osc2Harmonic.connect(gHarm);
  gHarm.connect(master2);

  osc2.start(t2);
  osc2.stop(t2 + 0.9);
  osc2Harmonic.start(t2);
  osc2Harmonic.stop(t2 + 0.9);
}

// 3. Front Desk Service Bell (Commented out)
function playFrontDeskBell(ctx) {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0.38, now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(1480, now);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(2960, now);
  g2.gain.setValueAtTime(0.2, now);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

  const osc3 = ctx.createOscillator();
  const g3 = ctx.createGain();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(4440, now);
  g3.gain.setValueAtTime(0.08, now);
  g3.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

  osc1.connect(master);
  osc2.connect(g2);
  g2.connect(master);
  osc3.connect(g3);
  g3.connect(master);

  [osc1, osc2, osc3].forEach((o) => {
    o.start(now);
    o.stop(now + 1.5);
  });
}

// 4. Subtle Soft Ping (Commented out)
function playSubtlePing(ctx) {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0.25, now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.08);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.38);

  osc.connect(master);
  osc.start(now);
  osc.stop(now + 0.38);
}

// 5. Warm Acoustic Marimba (Commented out)
function playWarmMarimba(ctx) {
  const now = ctx.currentTime;

  const master1 = ctx.createGain();
  master1.connect(ctx.destination);
  master1.gain.setValueAtTime(0.35, now);
  master1.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(523.25, now);
  osc1.connect(master1);
  osc1.start(now);
  osc1.stop(now + 0.3);

  const t2 = now + 0.08;
  const master2 = ctx.createGain();
  master2.connect(ctx.destination);
  master2.gain.setValueAtTime(0.0001, now);
  master2.gain.setValueAtTime(0.35, t2);
  master2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.45);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(783.99, t2);
  osc2.connect(master2);
  osc2.start(t2);
  osc2.stop(t2 + 0.45);
}
*/

/**
 * Ascending Melody (G5 -> C6 -> E6)
 * Kept as the active notification chime.
 */
function playSoftMelody(ctx) {
  const now = ctx.currentTime;
  const notes = [
    { freq: 783.99, delay: 0.0, dur: 0.25, vol: 0.22 },
    { freq: 1046.5, delay: 0.1, dur: 0.25, vol: 0.25 },
    { freq: 1318.51, delay: 0.2, dur: 0.7, vol: 0.32 },
  ];

  notes.forEach(({ freq, delay, dur, vol }) => {
    const t = now + delay;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + dur);
  });
}

/**
 * Play sound (Ascending Melody)
 */
export function playSoundById(soundId) {
  if (soundId === "silent") return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const play = () => {
      try {
        playSoftMelody(ctx);
      } catch (err) {
        console.warn("playSoftMelody error:", err);
      }
    };

    if (ctx.state === "suspended") {
      ctx.resume()
        .then(play)
        .catch((err) => {
          console.warn("AudioContext resume failed:", err);
          play();
        });
    } else {
      play();
    }
  } catch (err) {
    console.warn("Audio playback not allowed or failed:", err);
  }
}

/**
 * Play the current notification sound (Ascending Melody)
 */
export function playCurrentNotificationSound() {
  playSoundById("soft_melody");
}

/**
 * Backward-compatible alias
 */
export const playBellNotificationSound = playCurrentNotificationSound;

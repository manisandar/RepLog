import { db } from './db.svelte.js';

// A single shared clock. Everything time-based (rest timer, elapsed time) derives
// from timestamps, so it stays correct even if the app was backgrounded.
export const clock = $state({ now: Date.now() });

setInterval(() => {
  clock.now = Date.now();
  checkRestDone();
}, 250);

document.addEventListener('visibilitychange', () => {
  clock.now = Date.now();
  checkRestDone();
});

let audioCtx;
function chime() {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime;
    [0, 0.18].forEach((offset, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i ? 1046.5 : 784, t0 + offset);
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.exponentialRampToValueAtTime(0.35, t0 + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.5);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + 0.55);
    });
  } catch { /* audio not available */ }
}

/** Must be called from a user gesture once, so iOS allows sound later */
export function unlockAudio() {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* ignore */ }
}

async function notify(label) {
  if (!db.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const body = label ? `Time for your next set of ${label}` : 'Time for your next set';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification('Rest is over', { body, tag: 'replog-rest', renotify: true, icon: './icon-192.png' });
    else new Notification('Rest is over', { body, tag: 'replog-rest' });
  } catch { /* best effort only */ }
}

function checkRestDone() {
  const r = db.active?.rest;
  if (!r || r.alerted || Date.now() < r.endsAt) return;
  r.alerted = true;
  // If we only notice long after it ended (app was frozen), don't blast sound; the UI shows "ended X ago"
  const late = Date.now() - r.endsAt > 5000;
  if (!late && db.settings.sound) chime();
  if (!late && db.settings.vibrate) { try { navigator.vibrate?.([200, 100, 200]); } catch { /* ignore */ } }
  if (document.hidden) notify(r.label);
}

export async function requestNotifications() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

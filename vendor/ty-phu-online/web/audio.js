// Short synthesized cues. The audio context is only opened on a user gesture.
import {storageKey,muted,paused} from './launcher.js';
const key = storageKey('sound');
let context, master, enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
export const soundOn = () => enabled;
function syncVolume() {
  if (master) master.gain.value = enabled && !muted && !paused ? .16 : 0;
}
window.addEventListener('typhu:host',syncVolume);
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      syncVolume();
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(()=>{});
  } catch { enabled = false; }
}
export function toggleSound() {
  enabled = !enabled;
  try { localStorage.setItem(key, enabled?'on':'off'); } catch {}
  unlock();
  syncVolume();
  cue('buy');
}

const notes = {
  roll:[196,132,175,124,158,110], land:[138,92], buy:[784,1175,1568],
  build:[294,440,587,880], reward:[659,784,988,1319], loss:[392,330,247],
  win:[523,659,784,1047,784,1047,1319]
};
export function cue(name) {
  if (!enabled || !master || !notes[name]) return;
  const tap = name==='roll' || name==='land';
  const length = tap ? .055 : .31;
  notes[name].forEach((hz,i)=>{
    const start = context.currentTime + i*(tap ? .067 : .102);
    const tone = context.createOscillator(), env = context.createGain();
    tone.type = tap ? 'triangle' : 'sine';
    tone.frequency.setValueAtTime(hz,start);
    if (tap) tone.frequency.exponentialRampToValueAtTime(hz*.35,start+length);
    env.gain.setValueAtTime(.001,start);
    env.gain.exponentialRampToValueAtTime(.55,start+.006);
    env.gain.exponentialRampToValueAtTime(.001,start+length);
    tone.connect(env).connect(master);
    tone.start(start);
    tone.stop(start+length);
  });
}

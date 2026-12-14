// Text-to-speech with a British voice when the browser has one.
if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.getVoices();

export function speak(text) {
  if (!('speechSynthesis' in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const v = voices.find((x) => /en-GB/i.test(x.lang)) || voices.find((x) => /^en/i.test(x.lang));
  if (v) u.voice = v;
  u.lang = v ? v.lang : 'en-GB';
  u.rate = 0.92;
  synth.speak(u);
  return true;
}

/** A voice for a speaker: A and unnamed lines get the first English voice, B the second */
function voiceFor(who) {
  const en = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  const gb = en.filter((v) => /en-GB/i.test(v.lang));
  const list = gb.length > 1 ? gb : en;
  return list.length ? list[who === 'B' ? Math.min(1, list.length - 1) : 0] : null;
}

/** "A: Hello" → { who: 'A', text: 'Hello' } */
export const parseLine = (l) => {
  const m = l.match(/^([A-Z]):\s*(.*)$/);
  return m ? { who: m[1], text: m[2] } : { who: '', text: l };
};

/**
 * Read lines one after another, two voices for A and B.
 * onLine(i) is called as each line starts and onLine(-1) at the end. Stop with stopSpeaking().
 */
export function speakLines(lines, { rate = 0.92, onLine = () => {} } = {}) {
  if (!('speechSynthesis' in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  lines.map(parseLine).forEach((line, i) => {
    const u = new SpeechSynthesisUtterance(line.text);
    const v = voiceFor(line.who);
    if (v) u.voice = v;
    u.lang = v ? v.lang : 'en-GB';
    u.rate = rate;
    u.pitch = line.who === 'B' ? 1.2 : line.who === 'A' ? 0.9 : 1;
    u.onstart = () => onLine(i);
    if (i === lines.length - 1) { u.onend = () => onLine(-1); u.onerror = () => onLine(-1); }
    synth.speak(u);
  });
  return true;
}

export const stopSpeaking = () => window.speechSynthesis?.cancel();

import beginner from '../data/beginner.js';
import elementary from '../data/elementary.js';
import preIntermediate from '../data/pre-intermediate.js';
import intermediate from '../data/intermediate.js';
import upperIntermediate from '../data/upper-intermediate.js';
import advanced from '../data/advanced.js';

export const COURSE = [beginner, elementary, preIntermediate, intermediate, upperIntermediate, advanced];
export const getLevel = (id) => COURSE.find((l) => l.id === id);

// Spaced-review intervals in days for boxes 0..5
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];

// sky top, sky bottom, near hills, far hills
export const SCENES = [
  ['#f6a86b', '#f9d29d', '#7a4a2a', '#b06c3c'],
  ['#6fa8dc', '#b9d8f2', '#3d6e4a', '#5b9a68'],
  ['#8e7cc3', '#d6c7f0', '#4b3d73', '#6f5ca8'],
  ['#4fb3bf', '#bfe9ec', '#1f5f63', '#2f8a8f'],
  ['#e57373', '#ffcdd2', '#7b2d2d', '#a94442'],
  ['#5c7cfa', '#c5d0ff', '#26346e', '#3e54b8'],
  ['#43a047', '#c8e6c9', '#1b5e20', '#2e7d32'],
  ['#ff8a65', '#ffe0b2', '#6d3a26', '#c0663f'],
  ['#26a69a', '#b2dfdb', '#004d40', '#00796b'],
  ['#7986cb', '#e8eaf6', '#283593', '#3f51b5'],
  ['#ab47bc', '#f3e5f5', '#4a148c', '#7b1fa2'],
  ['#ffa726', '#fff3e0', '#5d4037', '#8d6e63'],
];
export const sceneColors = (i) => SCENES[i % SCENES.length];

/** "Sentence with ___|CORRECT|wrong|wrong" → { q, answer, opts } */
export const parseQ = (s) => {
  const [q, ...opts] = s.split('|');
  return { q, answer: opts[0], opts };
};
/** "word|meaning|example" → { w, m, ex } */
export const parseV = (s) => {
  const [w, m, ex] = s.split('|');
  return { w, m, ex: ex || '' };
};

export const shuffle = (a) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** Put the answer into the gap(s); contractions ('m, 's…) join the word before. */
export function fill(q, a) {
  if (!q.includes('___')) return `${q} → ${a}`;
  const gaps = q.split('___').length - 1;
  const parts = a.split(' / ');
  const list = gaps > 1 && parts.length === gaps ? parts : [a];
  list.forEach((p) => {
    q = /^['’]/.test(p) ? q.replace(/ ?___/, p) : q.replace('___', p);
  });
  return q;
}

export function grade(pct) {
  if (pct >= 90) return { t: 'Excellent!', e: '🏆', c: '#16a34a' };
  if (pct >= 75) return { t: 'Very good!', e: '🌟', c: '#22c55e' };
  if (pct >= 60) return { t: 'Good', e: '👍', c: '#f59e0b' };
  if (pct >= 40) return { t: 'Almost there', e: '💪', c: '#fb923c' };
  return { t: 'Let’s try again', e: '📘', c: '#ff5247' };
}

export const levelGradient = (lv) => `linear-gradient(135deg, ${lv.colors[0]}, ${lv.colors[1]})`;
export const wordCount = (t) => (t.trim().match(/\S+/g) || []).length;

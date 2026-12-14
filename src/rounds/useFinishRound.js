import { addWords, progressOf, roundDone, touchStreak, useStore } from '../lib/store.jsx';
import { ROUND_META } from '../lib/units.js';

/** [done, finish] for rounds you complete with a button. Pass `words` to save them to the review deck. */
export function useFinishRound(lv, unit, lesson, roundId, words) {
  const { state, update, addCoins, toast } = useStore();
  const done = roundDone(state, lv.id, unit.uid, lesson.id, roundId);

  const finish = () => {
    if (done) return;
    const meta = ROUND_META[roundId];
    const fresh = words ? words.filter((s) => !state.words[s.split('|')[0]]).length : 0;
    update((d) => {
      progressOf(d, lv.id, unit.uid, lesson.id)[roundId] = true;
      if (words) addWords(d, lv.id, unit.uid, words);
    });
    addCoins(meta.coins || 0, meta.label);
    if (fresh) setTimeout(() => toast(`${fresh} added to your word deck`), 1900);
  };

  return [done, finish];
}

/** Save a score (0–100); coins = 2 per extra correct answer compared with your best. Returns the best score. */
export function useSaveScore(lv, unit, lesson, roundId) {
  const { state, update, addCoins } = useStore();
  const best = (state.progress[`${lv.id}:${unit.uid}:${lesson.id}`] || {})[roundId];
  const prevBest = typeof best === 'number' ? best : -1;

  const save = (pct, total) => {
    if (pct > prevBest) {
      update((d) => {
        progressOf(d, lv.id, unit.uid, lesson.id)[roundId] = pct;
        touchStreak(d);
      });
      addCoins(Math.round(((pct - Math.max(prevBest, 0)) / 100) * total) * 2, ROUND_META[roundId].label);
    } else {
      update(touchStreak);
    }
    return Math.max(pct, prevBest);
  };

  return [prevBest, save];
}

import { useState } from 'react';
import { BOX_DAYS, shuffle } from '../lib/course.js';
import { addDays, today } from '../lib/dates.js';
import { dueWords, logDay, touchStreak, useStore } from '../lib/store.jsx';
import { Empty, Flashcard, MobileTop, SpeakButton } from '../components/ui.jsx';

export default function Words() {
  const { state } = useStore();
  const [search, setSearch] = useState('');
  // deck is fixed when the page opens so cards don't jump while you review
  const [deck, setDeck] = useState(() => ({ list: shuffle(dueWords(state)).map(([w]) => w), k: 0, known: 0 }));
  const all = Object.entries(state.words).sort((a, b) => a[0].localeCompare(b[0]));
  const shown = all.filter(([w]) => w.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <MobileTop />
      <h1>Vocabulary review</h1>
      <p className="muted">
        Words come back after 1, 3, 7, 16 and 35 days. Say “I knew it” and a word waits longer; say “Again” and it comes back tomorrow.
      </p>

      <div className="card" style={{ margin: '16px 0' }}>
        {deck.list.length === 0 ? (
          <Empty icon="🎉">
            <p>No words to review right now.{all.length ? '' : ' Open a lesson and save its vocabulary.'}</p>
          </Empty>
        ) : deck.k >= deck.list.length ? (
          <Empty icon="✅">
            <p>
              Review finished: {deck.known} known, {deck.list.length - deck.known} to repeat.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => setDeck({ list: shuffle(dueWords(state)).map(([w]) => w), k: 0, known: 0 })}
            >
              OK
            </button>
          </Empty>
        ) : (
          <ReviewCard word={deck.list[deck.k]} deck={deck} setDeck={setDeck} />
        )}
      </div>

      <div className="card stack">
        <div className="row spread">
          <h2>All my words ({all.length})</h2>
          <input className="search" placeholder="Search…" aria-label="Search words" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <table className="vocab-table">
          <tbody>
            {shown.map(([w, d]) => (
              <tr key={w}>
                <td>
                  {w} <SpeakButton text={w} />
                </td>
                <td>{d.m}</td>
                <td className="muted small" title={`Box ${d.box} of 5`}>
                  {'●'.repeat(d.box)}
                  {'○'.repeat(5 - d.box)}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td className="muted">No words yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ReviewCard({ word, deck, setDeck }) {
  const { state, update, addCoins } = useStore();
  const d = state.words[word];

  const rate = (knew) => {
    update((s) => {
      const w = s.words[word];
      w.box = knew ? Math.min(w.box + 1, BOX_DAYS.length - 1) : 0;
      w.due = addDays(today(), knew ? BOX_DAYS[w.box] : 1);
      touchStreak(s);
      logDay(s, 'w');
    });
    if (knew) addCoins(1);
    setDeck({ ...deck, k: deck.k + 1, known: deck.known + (knew ? 1 : 0) });
  };

  return (
    <>
      <div className="row spread" style={{ marginBottom: 14 }}>
        <span className="chip grey">
          {deck.k + 1} / {deck.list.length}
        </span>
        <SpeakButton text={word} />
      </div>
      <Flashcard key={word} front={word} back={d.m} example={d.ex} hint="tap to see the meaning" />
      <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
        <button type="button" className="btn bad" onClick={() => rate(false)}>✗ Again</button>
        <button type="button" className="btn ok" onClick={() => rate(true)}>✓ I knew it</button>
      </div>
    </>
  );
}

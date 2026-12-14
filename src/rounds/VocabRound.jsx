import { useMemo, useState } from 'react';
import { parseV, shuffle } from '../lib/course.js';
import { speak } from '../lib/speech.js';
import { Flashcard, SpeakButton } from '../components/ui.jsx';
import { useFinishRound } from './useFinishRound.js';

/** Vocabulary (File units) and Useful phrases (Practical English) */
export default function VocabRound({ lv, unit, lesson, roundId, data }) {
  const isPhrases = roundId === 'phrases';
  const list = isPhrases ? unit.practice.p : data.v;
  const [done, finish] = useFinishRound(lv, unit, lesson, roundId, list);
  const words = useMemo(() => list.map(parseV), [list]);
  const [cards, setCards] = useState(null);
  const [k, setK] = useState(0);

  return (
    <div className="stack">
      <div className="row spread">
        <h2>{isPhrases ? 'Useful phrases' : `Vocabulary: ${data.vt || 'key words'}`}</h2>
        <div className="row">
          {cards ? (
            <button type="button" className="btn sm ghost" onClick={() => setCards(null)}>📋 List</button>
          ) : (
            <button type="button" className="btn sm ghost" onClick={() => { setCards(shuffle(words)); setK(0); }}>🃏 Flashcards</button>
          )}
          <button type="button" className="btn sm ghost" onClick={() => speak(words.map((w) => w.w).join('. '))}>🔊 Listen to all</button>
        </div>
      </div>

      {cards ? (
        <div>
          <Flashcard key={k} front={cards[k].w} back={cards[k].m} example={cards[k].ex} />
          <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
            <button type="button" className="btn sm ghost" aria-label="Previous card" onClick={() => setK((k - 1 + cards.length) % cards.length)}>←</button>
            <span className="chip grey">{k + 1}/{cards.length}</span>
            <button type="button" className="btn sm ghost" aria-label="Next card" onClick={() => setK((k + 1) % cards.length)}>→</button>
            <SpeakButton text={cards[k].w} />
          </div>
        </div>
      ) : (
        <table className="vocab-table">
          <tbody>
            {words.map((w) => (
              <tr key={w.w}>
                <td>{w.w} <SpeakButton text={w.w} /></td>
                <td>
                  {w.m}
                  {w.ex && <div className="muted small">“{w.ex}”</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="row">
        {done ? (
          <span className="chip ok">✓ Saved to your review deck</span>
        ) : (
          <button type="button" className="btn" onClick={finish}>Save to my word deck ✓</button>
        )}
      </div>
    </div>
  );
}

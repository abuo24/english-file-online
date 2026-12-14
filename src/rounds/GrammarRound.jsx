import { Fragment } from 'react';
import { SpeakButton } from '../components/ui.jsx';
import { useFinishRound } from './useFinishRound.js';
import { useLessonTeach } from './teachUi.jsx';

// tables and rules are our own course text and may contain <b> tags
const Html = ({ as: Tag = 'span', html, ...rest }) => <Tag {...rest} dangerouslySetInnerHTML={{ __html: html }} />;

function Table({ rows }) {
  const [h, ...body] = rows.map((r) => r.split('|'));
  return (
    <div className="table-wrap">
      <table className="g-table">
        <thead><tr>{h.map((c, i) => <Html as="th" key={i} html={c} />)}</tr></thead>
        <tbody>
          {body.map((r, k) => (
            <tr key={k}>{r.map((c, i) => <Html as="td" key={i} html={c} />)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 1. Explanation: rules and examples, then (when written) tables, Uzbek comparison, traps and common mistakes */
export default function GrammarRound({ lv, unit, lesson, roundId, data }) {
  const [done, finish] = useFinishRound(lv, unit, lesson, roundId);
  const t = useLessonTeach(lv, lesson);
  return (
    <div className="stack">
      {data.g.map((g, k) => (
        <Fragment key={g.h}>
          {k > 0 && <hr className="divider" />}
          <div className="stack">
            <h2>{g.h}</h2>
            <div className="rule-box">
              <b>Rules</b>
              <ul>
                {g.r.map((r) => <Html as="li" key={r} html={r} />)}
              </ul>
            </div>
            <ul className="examples">
              {g.e.map((e) => (
                <li key={e}>
                  <span>{e}</span>
                  <SpeakButton text={e} />
                </li>
              ))}
            </ul>
          </div>
        </Fragment>
      ))}

      {t && (
        <>
          {t.tbls?.map((tb) => (
            <div className="stack" key={tb.t} style={{ gap: 8 }}>
              <h3>📊 {tb.t}</h3>
              <Table rows={tb.r} />
            </div>
          ))}
          {t.uz?.length > 0 && (
            <div className="rule-box uz-box">
              <b>Compared with Uzbek</b>
              <ul>{t.uz.map((x) => <Html as="li" key={x} html={x} />)}</ul>
            </div>
          )}
          {t.traps?.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <h3>🪤 Uzbek → English traps</h3>
              <Table rows={['O‘zbekcha|✗ Typical mistake|✓ Correct English', ...t.traps]} />
            </div>
          )}
          {t.mx?.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <h3>⚠️ Common mistakes</h3>
              <ul className="mistakes">
                {t.mx.map((m) => {
                  const [w, r, why] = m.split('|');
                  return (
                    <li key={m}>
                      <span className="w">✗ {w}</span>
                      <span className="r">✓ {r}</span>
                      {why && <span className="muted small">{why}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </>
      )}

      <div className="row">
        {done ? (
          <span className="chip ok">✓ Grammar studied</span>
        ) : (
          <button type="button" className="btn" onClick={finish}>I understand it ✓</button>
        )}
      </div>
    </div>
  );
}

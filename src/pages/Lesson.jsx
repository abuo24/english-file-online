import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getLevel } from '../lib/course.js';
import { ROUND_META, getLesson, getUnit, getUnits, lessonPath } from '../lib/units.js';
import { lessonProgress, lessonScore, progressOf, roundDone, useStore } from '../lib/store.jsx';
import { MobileTop, unitBackground, unitLabel } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';
import GrammarRound from '../rounds/GrammarRound.jsx';
import VocabRound from '../rounds/VocabRound.jsx';
import QuizRound from '../rounds/QuizRound.jsx';
import ReadingRound from '../rounds/ReadingRound.jsx';
import ListeningRound from '../rounds/ListeningRound.jsx';
import DictationRound from '../rounds/DictationRound.jsx';
import SpeakingRound from '../rounds/SpeakingRound.jsx';
import WritingRound from '../rounds/WritingRound.jsx';
import DialogueRound from '../rounds/DialogueRound.jsx';
import TranslateRound from '../rounds/TranslateRound.jsx';
import TextARound from '../rounds/TextARound.jsx';
import TextBRound from '../rounds/TextBRound.jsx';
import BonusRound from '../rounds/BonusRound.jsx';

const ROUND_VIEWS = {
  grammar: GrammarRound,
  translate: TranslateRound,
  texta: TextARound,
  textb: TextBRound,
  bonus: BonusRound,
  vocab: VocabRound,
  phrases: VocabRound,
  exercise: QuizRound,
  practicequiz: QuizRound,
  revgrammar: QuizRound,
  revvocab: QuizRound,
  checkup: QuizRound,
  reading: ReadingRound,
  listening: ListeningRound,
  dictation: DictationRound,
  speaking: SpeakingRound,
  revspeaking: SpeakingRound,
  roleplay: SpeakingRound,
  writing: WritingRound,
  dialogue: DialogueRound,
};

export default function Lesson() {
  const { levelId, unitId, lessonId, round } = useParams();
  const { state, tmarks } = useStore();
  // on phones the rounds are one scrolling strip: keep the open round in view
  const strip = useRef(null);
  useEffect(() => {
    const nav = strip.current;
    const tab = nav?.querySelector('.round-tab.active');
    if (nav && tab && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: tab.offsetLeft - nav.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth' });
    }
  }, [lessonId, round]);
  const lv = getLevel(levelId);
  const unit = lv && getUnit(lv, unitId);
  const lesson = unit && getLesson(unit, lessonId);
  if (!lesson) return <NotFound />;
  if (!round || !lesson.rounds.includes(round)) return <Navigate to={lessonPath(lv, unit, lesson, lesson.rounds[0])} replace />;

  const Round = ROUND_VIEWS[round];
  const data = lesson.data || null; // a File lesson's own content
  const score = data ? lessonScore(state, lv.id, unit.uid, lesson.id, tmarks) : null;

  // where "Next" goes: next round → next lesson → next unit
  const rIdx = lesson.rounds.indexOf(round);
  const lIdx = unit.lessons.indexOf(lesson);
  const units = getUnits(lv);
  const nextUnit = units[units.indexOf(unit) + 1];
  let next = null;
  if (rIdx + 1 < lesson.rounds.length) {
    const r = lesson.rounds[rIdx + 1];
    next = { to: lessonPath(lv, unit, lesson, r), label: `Next: ${ROUND_META[r].label} →`, ghost: true };
  } else if (lIdx + 1 < unit.lessons.length) {
    const l = unit.lessons[lIdx + 1];
    next = { to: lessonPath(lv, unit, l), label: `Next lesson: ${l.code} →` };
  } else if (nextUnit) {
    next = { to: `/unit/${lv.id}/${nextUnit.uid}`, label: `Next: ${unitLabel(nextUnit)} →` };
  }

  return (
    <>
      <MobileTop />
      <Link className="back" to={`/unit/${lv.id}/${unit.uid}`}>← {unitLabel(unit)}: {unit.title}</Link>

      <div className="lesson-head" style={{ background: unitBackground(unit) }}>
        <div className="row spread">
          <span className="chip">{lv.name} · {lesson.code}</span>
          <span className="row" style={{ gap: 6 }}>
            {score && score.main != null && score.main !== '' && <span className="chip">Score {score.main}/20{score.bonus != null && score.bonus !== '' ? ` · bonus ${score.bonus}/4` : ''}</span>}
            <span className="chip">{Math.round(lessonProgress(state, lv.id, unit, lesson) * 100)}% done</span>
          </span>
        </div>
        <h1 style={{ marginTop: 10 }}>{lesson.title}</h1>
        <div className="small" style={{ opacity: 0.92 }}>{lesson.sub}</div>
      </div>

      <nav className="rounds" aria-label="Lesson rounds" ref={strip}>
        {lesson.rounds.map((r) => {
          const done = roundDone(state, lv.id, unit.uid, lesson.id, r);
          return (
            <Link
              key={r}
              to={lessonPath(lv, unit, lesson, r)}
              className={`round-tab ${r === round ? 'active' : ''} ${done ? 'done' : ''}`}
              aria-current={r === round ? 'page' : undefined}
            >
              <span className="tick">✓</span>
              {ROUND_META[r].icon} {ROUND_META[r].label}
            </Link>
          );
        })}
      </nav>

      <section className="card">
        {/* key resets a round's own state when you move to another lesson */}
        <Round key={`${lv.id}-${unit.uid}-${lesson.id}-${round}`} lv={lv} unit={unit} lesson={lesson} roundId={round} data={data} />
      </section>

      {data && (tmarks ? <TeacherMarkView mark={tmarks[`${lv.id}:${unit.uid}:${lesson.id}`]} lesson={lesson} /> : <TeacherMark lv={lv} unit={unit} lesson={lesson} />)}

      {next && (
        <div className="row spread" style={{ marginTop: 16 }}>
          <span />
          <Link className={`btn ${next.ghost ? 'ghost' : ''}`} to={next.to}>{next.label}</Link>
        </div>
      )}
    </>
  );
}

/** Your teacher's mark for the lesson (main /20, bonus /4); it replaces the score worked out from the rounds */
function TeacherMark({ lv, unit, lesson }) {
  const { state, update, toast } = useStore();
  const mark = (state.progress[`${lv.id}:${unit.uid}:${lesson.id}`] || {}).mark || { main: '', bonus: '' };
  const [m, setM] = useState(mark);
  const num = (v, max) => (v === '' ? '' : Math.max(0, Math.min(max, Math.round(+v) || 0)));
  const save = () => {
    const next = { main: num(m.main, 20), bonus: num(m.bonus, 4) };
    update((d) => { progressOf(d, lv.id, unit.uid, lesson.id).mark = next; });
    setM(next);
    toast('Mark saved');
  };
  return (
    <details className="card teacher-mark" style={{ marginTop: 16 }}>
      <summary className="small muted">🧑‍🏫 Teacher’s mark for {lesson.code} {mark.main !== '' && <b>· {mark.main}/20{mark.bonus !== '' && ` · bonus ${mark.bonus}/4`}</b>}</summary>
      <div className="row" style={{ gap: 10, marginTop: 10, alignItems: 'flex-end' }}>
        <label className="field">Main /20<input type="number" min="0" max="20" value={m.main} onChange={(e) => setM({ ...m, main: e.target.value })} /></label>
        <label className="field">Bonus /4<input type="number" min="0" max="4" value={m.bonus} onChange={(e) => setM({ ...m, bonus: e.target.value })} /></label>
        <button type="button" className="btn sm" onClick={save}>Save</button>
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>Leave both empty to use the score from Translate (/12) + Text B (/8) and Bonus (/4).</p>
    </details>
  );
}

/** With accounts your teacher marks lessons on the Admin page; you see the mark and comment here */
function TeacherMarkView({ mark, lesson }) {
  if (!mark || (mark.main === '' && mark.bonus === '' && !mark.comment)) return null;
  return (
    <div className="card teacher-mark" style={{ marginTop: 16 }}>
      <div className="small">
        🧑‍🏫 <b>Teacher’s mark for {lesson.code}</b>
        {mark.main !== '' && <> · {mark.main}/20</>}
        {mark.bonus !== '' && <> · bonus {mark.bonus}/4</>}
      </div>
      {mark.comment && <p className="small" style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{mark.comment}</p>}
    </div>
  );
}

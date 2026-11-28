// The handbook ("Cẩm nang"): lessons with boards you can step through and small quizzes.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from './Board.tsx';
import { CoachText } from './CoachPanel.tsx';
import { CHEATSHEET, CHEATSHEET_ID, LESSONS, PARTS } from '../guide/index.ts';
import type { Draw, GuideExample, GuideLesson, GuideQuiz } from '../guide/types.ts';
import { playSound } from '../sound.ts';

const READ_KEY = 'chess-learn-ai.guide-read';
const LAST_KEY = 'chess-learn-ai.guide-last';

function loadRead(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private window: progress just isn't remembered
  }
}

const BRUSHES = ['green', 'red', 'blue', 'yellow'] as const;
function toArrows(draw: Draw[] | undefined): Arrow[] {
  return (draw ?? []).map((d) => {
    const [shape, colour] = d.split(':');
    const brush = BRUSHES.find((b) => b === colour) ?? 'green';
    return shape.length === 4 ? { from: shape.slice(0, 2), to: shape.slice(2, 4), brush } : { from: shape, brush };
  });
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// ---- example: a line to step through ----------------------------------------------------------

function ExamplePlayer({ ex }: { ex: GuideExample }) {
  const frames = useMemo(() => {
    const c = new Chess(ex.fen);
    const out: { fen: string; last: [string, string] | null; san: string }[] = [{ fen: ex.fen, last: null, san: '' }];
    for (const step of ex.moves ?? []) {
      try {
        const m = c.move(step.san);
        out.push({ fen: c.fen(), last: [m.from, m.to], san: m.san });
      } catch {
        break;
      }
    }
    return out;
  }, [ex]);
  const [i, setI] = useState(0);
  const steps = ex.moves ?? [];
  const max = frames.length - 1;
  const go = (n: number) => {
    const next = Math.max(0, Math.min(max, n));
    if (next !== i && next > 0) playSound('move');
    setI(next);
  };
  const first = new Chess(ex.fen);
  const orientation = ex.orientation ?? first.turn();
  const startNo = Number(ex.fen.split(' ')[5] ?? 1);
  const whiteFirst = first.turn() === 'w';
  const label = (k: number) => {
    const white = whiteFirst ? k % 2 === 0 : k % 2 === 1;
    const no = startNo + Math.floor((k + (whiteFirst ? 0 : 1)) / 2);
    return white ? `${no}.` : k === 0 ? `${no}…` : '';
  };
  const cur = i === 0 ? null : steps[i - 1];

  return (
    <div
      className="g-example"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
      }}
    >
      <div className="g-board">
        <Board fen={frames[i].fen} orientation={orientation} interactive={false} lastMove={frames[i].last} arrows={toArrows(cur ? cur.draw : ex.draw)} onMove={() => undefined} />
      </div>
      <div className="g-example-side">
        <div className="g-example-title">{ex.title}</div>
        <div className="g-turn">{first.turn() === 'w' ? 'Trắng' : 'Đen'} đi trước{orientation === 'b' ? ' · nhìn từ phía Đen' : ''}</div>
        <p className={`g-note ${i === 0 ? '' : 'step'}`}>{cur ? (cur.note ?? '') : ex.note}</p>
        {max > 0 && (
          <>
            <div className="g-steps">
              <button className={`g-step ${i === 0 ? 'active' : ''}`} onClick={() => go(0)}>
                Thế cờ
              </button>
              {steps.slice(0, max).map((_, k) => (
                <button key={k} className={`g-step ${i === k + 1 ? 'active' : ''}`} onClick={() => go(k + 1)}>
                  {label(k) && <i>{label(k)}</i>}
                  {frames[k + 1].san}
                </button>
              ))}
            </div>
            <div className="g-nav">
              <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Lùi một nước">
                ‹ Lùi
              </button>
              <button className="primary" onClick={() => go(i + 1)} disabled={i === max}>
                {i === 0 ? 'Xem từng nước ›' : 'Tiếp ›'}
              </button>
              <span className="g-count">
                {i}/{max}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---- quiz: find the move ------------------------------------------------------------------------

function QuizBoard({ quiz, onSolved }: { quiz: GuideQuiz; onSolved: () => void }) {
  const [state, setState] = useState<'ask' | 'wrong' | 'right'>('ask');
  const [attempt, setAttempt] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState<{ fen: string; last: [string, string] } | null>(null);
  // Answers are compared as from/to squares, so "Nc7+" and "Nxc7+" spellings both work.
  const answers = useMemo(
    () =>
      quiz.answers.flatMap((san) => {
        try {
          const m = new Chess(quiz.fen).move(san);
          return [{ uci: m.from + m.to + (m.promotion ?? ''), san: m.san }];
        } catch {
          return [];
        }
      }),
    [quiz],
  );
  const orientation = quiz.orientation ?? new Chess(quiz.fen).turn();

  const play = (san: string): { fen: string; last: [string, string] } => {
    const c = new Chess(quiz.fen);
    const m = c.move(san);
    return { fen: c.fen(), last: [m.from, m.to] };
  };
  const onMove = (uci: string) => {
    const hit = answers.find((x) => x.uci === uci || (uci.length === 4 && x.uci.slice(0, 4) === uci));
    if (hit) {
      setSolved(play(hit.san));
      setState('right');
      playSound('brilliant');
      onSolved();
    } else {
      setState('wrong');
      playSound('mistake');
      setAttempt((n) => n + 1); // remount the board so the piece goes back
    }
  };

  return (
    <div className={`g-example g-quiz ${state}`}>
      <div className="g-board">
        <Board
          key={attempt}
          fen={solved ? solved.fen : quiz.fen}
          orientation={orientation}
          interactive={state !== 'right'}
          lastMove={solved ? solved.last : null}
          arrows={state === 'right' ? toArrows(quiz.draw) : []}
          onMove={onMove}
        />
      </div>
      <div className="g-example-side">
        <div className="g-example-title">Bài thử</div>
        <p className="g-note">{quiz.prompt}</p>
        {state === 'ask' && <p className="g-quiz-msg">Kéo quân trên bàn cờ để trả lời.</p>}
        {state === 'wrong' && <p className="g-quiz-msg bad">Chưa đúng. Thử lại nhé.</p>}
        {state === 'right' && (
          <div className="g-quiz-msg good">
            <b>Đúng: {answers[0]?.san ?? quiz.answers[0]}</b>
            <p>{quiz.explain}</p>
          </div>
        )}
        {state !== 'right' && (
          <div className="g-nav">
            <button onClick={() => setShowHint(true)} disabled={showHint}>
              Gợi ý
            </button>
            <button
              onClick={() => {
                setSolved(play(quiz.answers[0]));
                setState('right');
              }}
            >
              Xem đáp án
            </button>
          </div>
        )}
        {showHint && state !== 'right' && <p className="g-hint">{quiz.hint}</p>}
      </div>
    </div>
  );
}

// ---- one lesson ---------------------------------------------------------------------------------

function LessonView({ lesson, partTitle, index, onQuizSolved }: { lesson: GuideLesson; partTitle: string; index: string; onQuizSolved: () => void }) {
  return (
    <article className="g-lesson">
      <div className="g-crumb">
        {partTitle} · Bài {index}
      </div>
      <h1>{lesson.title}</h1>
      <div className="g-rule">
        <span>Quy tắc</span>
        <p>{lesson.rule}</p>
      </div>
      <section>
        <h2>Vì sao</h2>
        <CoachText text={lesson.why} allowed={null} streaming={false} />
      </section>
      <section>
        <h2>Ví dụ trên bàn cờ</h2>
        {lesson.examples.map((ex, i) => (
          <ExamplePlayer key={i} ex={ex} />
        ))}
      </section>
      <div className="g-two">
        <section className="g-list bad">
          <h2>Sai lầm hay gặp</h2>
          <ul>
            {lesson.mistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </section>
        <section className="g-list q">
          <h2>Tự hỏi khi chơi</h2>
          <ul>
            {lesson.ask.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </section>
      </div>
      {lesson.quiz && lesson.quiz.length > 0 && (
        <section>
          <h2>Thử ngay</h2>
          {lesson.quiz.map((q, i) => (
            <QuizBoard key={i} quiz={q} onSolved={onQuizSolved} />
          ))}
        </section>
      )}
    </article>
  );
}

// ---- the handbook -------------------------------------------------------------------------------

export function Guide({ onExit, initialLesson, exitLabel }: { onExit: () => void; initialLesson?: string | null; exitLabel: string }) {
  const [read, setRead] = useState(loadRead);
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<string>(() => {
    const wanted = initialLesson ?? localStorage.getItem(LAST_KEY);
    return wanted && (wanted === CHEATSHEET_ID || LESSONS.some((l) => l.lesson.id === wanted)) ? wanted : (LESSONS[0]?.lesson.id ?? CHEATSHEET_ID);
  });
  const content = useRef<HTMLDivElement>(null);
  const activeToc = useRef<HTMLButtonElement>(null);

  const open = (id: string) => {
    setCurrent(id);
    store(LAST_KEY, id);
  };
  const firstRun = useRef(true);
  useEffect(() => {
    content.current?.scrollTo({ top: 0 });
    // Keep the contents list following the lesson: centred, instantly on open and smoothly afterwards.
    const item = activeToc.current;
    const box = item?.closest('.g-toc-scroll') as HTMLElement | null;
    if (item && box) {
      const top = item.offsetTop - (box.clientHeight - item.offsetHeight) / 2;
      box.scrollTo({ top: Math.max(0, top), behavior: firstRun.current ? 'instant' : 'smooth' });
    }
    firstRun.current = false;
  }, [current]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const markRead = (id: string) =>
    setRead((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev).add(id);
      store(READ_KEY, JSON.stringify([...next]));
      return next;
    });

  const q = fold(query.trim());
  const matches = (l: GuideLesson) => !q || fold(`${l.title} ${l.rule} ${l.why} ${l.mistakes.join(' ')} ${l.ask.join(' ')}`).includes(q);

  const pos = LESSONS.findIndex((l) => l.lesson.id === current);
  const entry = pos >= 0 ? LESSONS[pos] : null;
  const next = pos >= 0 ? (LESSONS[pos + 1]?.lesson.id ?? CHEATSHEET_ID) : null;
  const total = LESSONS.length;

  return (
    <div className="app guide">
      <header className="topbar">
        <div className="brand">Cẩm nang cờ vua</div>
        <div className="opponent">
          Đã đọc <b>{[...read].filter((id) => LESSONS.some((l) => l.lesson.id === id)).length}</b>/{total} bài
        </div>
        <button className="review-back" onClick={onExit}>
          {exitLabel}
        </button>
      </header>
      <div className="g-layout">
        <nav className="g-toc">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm: ghim, nhập thành, tốt thông…" aria-label="Tìm trong cẩm nang" />
          <div className="g-toc-scroll">
            <button ref={current === CHEATSHEET_ID ? activeToc : undefined} className={`g-toc-item sheet ${current === CHEATSHEET_ID ? 'active' : ''}`} onClick={() => open(CHEATSHEET_ID)}>
              Tóm tắt một trang
            </button>
            {PARTS.map((part, pi) => {
              const list = part.lessons.filter(matches);
              if (list.length === 0) return null;
              return (
                <div key={part.id} className="g-toc-part">
                  <div className="g-toc-title">
                    <span>{pi + 1}</span>
                    {part.title}
                    <i>
                      {part.lessons.filter((l) => read.has(l.id)).length}/{part.lessons.length}
                    </i>
                  </div>
                  {list.map((l) => (
                    <button key={l.id} ref={current === l.id ? activeToc : undefined} className={`g-toc-item ${current === l.id ? 'active' : ''} ${read.has(l.id) ? 'read' : ''}`} onClick={() => open(l.id)}>
                      {l.title}
                    </button>
                  ))}
                </div>
              );
            })}
            {q && PARTS.every((p) => !p.lessons.some(matches)) && <div className="g-toc-empty">Không có bài nào khớp.</div>}
          </div>
        </nav>

        <div className="g-content" ref={content}>
          {entry ? (
            <div key={entry.lesson.id} className="g-page">
              <LessonView
                lesson={entry.lesson}
                partTitle={entry.part.title}
                index={`${PARTS.indexOf(entry.part) + 1}.${entry.part.lessons.indexOf(entry.lesson) + 1}`}
                onQuizSolved={() => undefined}
              />
              <div className="g-foot">
                {pos > 0 && <button onClick={() => open(LESSONS[pos - 1].lesson.id)}>‹ Bài trước</button>}
                <button
                  className="primary"
                  onClick={() => {
                    markRead(entry.lesson.id);
                    if (next) open(next);
                  }}
                >
                  {read.has(entry.lesson.id) ? 'Bài tiếp ›' : 'Đã hiểu · Bài tiếp ›'}
                </button>
              </div>
            </div>
          ) : (
            <div className="g-page">
              <article className="g-lesson">
                <div className="g-crumb">Liếc lại trước mỗi ván</div>
                <h1>Tóm tắt một trang</h1>
                <div className="g-sheet">
                  {CHEATSHEET.map((group) => (
                    <section key={group.title}>
                      <h2>{group.title}</h2>
                      <ol>
                        {group.rules.map((r, i) => (
                          <li key={i}>
                            {r.text}
                            {r.lesson && LESSONS.some((l) => l.lesson.id === r.lesson) && (
                              <button className="link" onClick={() => open(r.lesson!)}>
                                xem bài
                              </button>
                            )}
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
              </article>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

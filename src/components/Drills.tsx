// Drills: the player solves again the positions where they went wrong in their own games.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from './Board.tsx';
import { BoardHoverContext, CoachText, type BoardHover, type StreamState } from './CoachPanel.tsx';
import { getDrills, sendDrillResult, streamCoach } from '../api.ts';
import { toBriefLine } from '../core/brief.ts';
import { conceptById } from '../core/concepts.ts';
import { sharedEngine } from '../core/engine.ts';
import { analyzePosition } from '../core/features.ts';
import { GRADE_INFO } from '../core/grade.ts';
import { refsFromFen } from '../core/refs.ts';
import { playSound } from '../sound.ts';
import type { Color, Drill, DrillQueue, EngineLine, PositionEval, ProviderId } from '../core/types.ts';

/** An answer loses at most this many points of winning chance and still counts as right. */
const CORRECT_DROP = 4;

interface Verdict {
  correct: boolean;
  playedSan: string;
  playedUci: string;
  fenAfter: string;
  winPlayed: number;
  winBest: number;
  best: EngineLine | null;
  /** The player repeated the move they played in the game. */
  sameMistake: boolean;
}

type Phase = 'solving' | 'judging' | 'result';

function whenText(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms)) return '';
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `sau ${min} phút`;
  const hours = Math.round(min / 60);
  if (hours < 36) return `sau ${hours} giờ`;
  return `sau ${Math.round(hours / 24)} ngày`;
}

function dateText(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function Drills({ onExit, provider, model }: { onExit: () => void; provider: ProviderId; model: string }) {
  const [queue, setQueue] = useState<DrillQueue | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('solving');
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  /** Result of the first attempt at each drill, by position in the queue. */
  const [scores, setScores] = useState<boolean[]>([]);
  const [dueAt, setDueAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [explain, setExplain] = useState<{ text: string; state: StreamState }>({ text: '', state: 'idle' });
  const [hover, setHover] = useState<BoardHover | null>(null);
  const [finished, setFinished] = useState(false);

  const sessionId = useRef(crypto.randomUUID());
  const evalRef = useRef<{ fen: string; promise: Promise<PositionEval> } | null>(null);
  const coachCtl = useRef<AbortController | null>(null);
  /** Bumped whenever the drill on screen changes, so late engine answers are dropped. */
  const token = useRef(0);

  const drill: Drill | null = queue && !finished ? (queue.due[index] ?? null) : null;

  useEffect(() => {
    let alive = true;
    getDrills(10).then(
      (q) => alive && setQueue(q),
      () => alive && setLoadError(true),
    );
    return () => {
      alive = false;
      coachCtl.current?.abort();
    };
  }, []);

  // Start thinking about the position as soon as it is shown.
  useEffect(() => {
    if (!drill) return;
    token.current++;
    evalRef.current = { fen: drill.fen, promise: sharedEngine('analysis').analyze(drill.fen) };
  }, [drill]);

  const side: Color = useMemo(() => {
    if (!drill) return 'w';
    try {
      return new Chess(drill.fen).turn();
    } catch {
      return 'w';
    }
  }, [drill]);

  const onMove = useCallback(
    async (uci: string) => {
      if (!drill || phase !== 'solving') return;
      const t = token.current;
      const board = new Chess(drill.fen);
      let mv;
      try {
        mv = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      } catch {
        return;
      }
      const fenAfter = board.fen();
      playSound(mv.captured ? 'capture' : 'move');
      setPhase('judging');
      setVerdict({ correct: false, playedSan: mv.san, playedUci: uci, fenAfter, winPlayed: 0, winBest: 0, best: null, sameMistake: false });

      const engine = sharedEngine('analysis');
      const before = evalRef.current?.fen === drill.fen ? evalRef.current.promise : engine.analyze(drill.fen);
      const ev = await before;
      const best = ev.lines[0] ?? null;
      let winBest = best?.win ?? 50;
      let winPlayed: number;
      if (best && best.uci === uci) {
        winPlayed = winBest;
      } else if (board.isCheckmate()) {
        winPlayed = 100;
      } else if (board.isGameOver()) {
        winPlayed = 50;
      } else {
        const after = await engine.analyze(fenAfter);
        winPlayed = after.lines[0] ? 100 - after.lines[0].win : 50;
      }
      if (t !== token.current) return;
      // A second search can score the move above the first search's best: that is no drop.
      winBest = Math.max(winBest, winPlayed);
      const sameMistake = mv.san.replace(/[+#]+$/, '') === drill.playedSan.replace(/[+#]+$/, '');
      const correct = !sameMistake && winBest - winPlayed < CORRECT_DROP;
      setVerdict({ correct, playedSan: mv.san, playedUci: uci, fenAfter, winPlayed, winBest, best, sameMistake });
      setPhase('result');
      playSound(correct ? 'brilliant' : 'mistake');

      // Only the first attempt at a drill counts and is reported.
      if (scores[index] === undefined) {
        setScores((s) => {
          const next = s.slice();
          next[index] = correct;
          return next;
        });
        sendDrillResult(drill.id, correct).then(
          (r) => t === token.current && setDueAt(r.dueAt),
          () => t === token.current && setSaveError(true),
        );
      }
    },
    [drill, index, phase, scores],
  );

  const resetView = useCallback(() => {
    coachCtl.current?.abort();
    setHover(null);
    setVerdict(null);
    setExplain({ text: '', state: 'idle' });
    setPhase('solving');
  }, []);

  const retry = useCallback(() => {
    resetView();
  }, [resetView]);

  const next = useCallback(() => {
    if (!queue) return;
    resetView();
    setDueAt(null);
    setSaveError(false);
    if (index + 1 >= queue.due.length) setFinished(true);
    else setIndex(index + 1);
  }, [index, queue, resetView]);

  const explainNow = useCallback(() => {
    if (!drill || !verdict?.best || !evalRef.current) return;
    coachCtl.current?.abort();
    const ctl = new AbortController();
    coachCtl.current = ctl;
    const fen = drill.fen;
    const best = verdict.best;
    const chosen = verdict.correct ? drill.playedSan : verdict.playedSan;
    setExplain({ text: '', state: 'streaming' });
    let acc = '';
    void evalRef.current.promise.then((ev) => {
      if (ctl.signal.aborted) return;
      return streamCoach(
        {
          sessionId: sessionId.current,
          provider,
          model,
          type: 'ask',
          question:
            `Đây là bài luyện lại sai lầm. Nước tốt nhất ở đây là ${best.san}, còn tôi đã đi ${chosen}. ` +
            `Giải thích trong tối đa 3 câu vì sao ${best.san} tốt hơn ${chosen}.`,
          fen,
          playerColor: side,
          lines: ev.lines.map((l) => toBriefLine(fen, l)),
          features: analyzePosition(fen),
        },
        (e) => {
          if (ctl.signal.aborted) return;
          if (e.type === 'delta') {
            acc += e.text;
            setExplain({ text: acc, state: 'streaming' });
          } else if (e.type === 'done') {
            setExplain({ text: e.text || acc, state: 'done' });
          } else {
            setExplain({ text: acc ? `${acc}\n${e.message}` : e.message, state: 'error' });
          }
        },
        ctl.signal,
      )
        .catch(() => undefined)
        .then(() => {
          if (!ctl.signal.aborted) setExplain((x) => (x.state === 'streaming' ? { ...x, state: 'done' } : x));
        });
    });
  }, [drill, model, provider, side, verdict]);

  // Space / Enter moves on once a result is showing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
      if (phase !== 'result' || finished) return;
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur?.();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, next, phase]);

  // ---- screens without a board ---------------------------------------------------------------

  const header = (right: string) => (
    <header className="topbar">
      <div className="brand">Chess Learn AI</div>
      <div className="opponent">Luyện lại sai lầm của chính bạn</div>
      <div className="status">{right}</div>
      <button onClick={onExit}>Thoát</button>
    </header>
  );

  if (loadError || !queue || queue.due.length === 0 || finished) {
    const right = scores.filter(Boolean).length;
    return (
      <div className="app drills">
        {header('')}
        <main className="drill-message">
          <div className="card drill-message-card">
            {loadError ? (
              <>
                <h2>Không tải được bài luyện</h2>
                <p>Không kết nối được server. Hãy chạy `npm run dev` rồi thử lại.</p>
              </>
            ) : !queue ? (
              <p className="drill-wait">Đang tải bài luyện…</p>
            ) : finished ? (
              <>
                <h2>Xong buổi luyện</h2>
                <div className="drill-score">
                  <span className="num">
                    {right}/{queue.due.length}
                  </span>
                  <span className="cap">đúng ngay lần đầu</span>
                </div>
                <p>
                  {right === queue.due.length
                    ? 'Bạn đã sửa được hết các sai lầm này. Chúng sẽ quay lại thưa dần.'
                    : 'Những bài chưa đúng sẽ sớm được hỏi lại, bài đúng sẽ quay lại thưa dần.'}
                </p>
              </>
            ) : (
              <>
                <h2>Chưa có bài nào đến hạn</h2>
                {queue.total === 0 ? (
                  <p>Bài luyện được tạo từ các nước Sai lầm và Sai lầm nghiêm trọng trong ván của bạn. Chơi thêm vài ván để có bài.</p>
                ) : (
                  <p>
                    Bạn có {queue.total} bài trong kho.
                    {queue.nextDueAt ? ` Bài tiếp theo đến hạn lúc ${dateText(queue.nextDueAt)}.` : ''}
                  </p>
                )}
              </>
            )}
            {(loadError || queue) && (
              <button className="primary" onClick={onExit}>
                Quay lại
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ---- one drill -----------------------------------------------------------------------------

  const d = drill!;
  const grade = GRADE_INFO[d.grade];
  const judged = phase === 'result' && verdict;
  const boardFen = phase === 'solving' || !verdict ? d.fen : verdict.fenAfter;
  const hoverElsewhere = !!hover?.fen && hover.fen !== boardFen;
  const shownFen = hoverElsewhere ? hover!.fen! : boardFen;
  const arrows: Arrow[] = [];
  if (judged && verdict.best && verdict.best.uci !== verdict.playedUci) {
    arrows.push({ from: verdict.best.uci.slice(0, 2), to: verdict.best.uci.slice(2, 4), brush: 'green' });
  }
  const shownArrows = hover ? (hoverElsewhere ? hover.arrows : [...arrows, ...hover.arrows]) : arrows;
  const lastMove: [string, string] | null =
    verdict && phase !== 'solving' && !hoverElsewhere ? [verdict.playedUci.slice(0, 2), verdict.playedUci.slice(2, 4)] : null;
  const isLast = index + 1 >= queue.due.length;
  const refs = judged && verdict.best ? refsFromFen(d.fen, [verdict.best.pv]) : null;
  const statusText = phase === 'solving' ? `${side === 'w' ? 'Trắng' : 'Đen'} đi — tìm nước tốt hơn` : phase === 'judging' ? 'Đang chấm…' : verdict?.correct ? 'Đúng' : 'Chưa đúng';

  return (
    <div className="app drills">
      {header(statusText)}
      <main className="layout">
        <section className="board-col">
          <div className="board-row">
            <Board
              fen={shownFen}
              orientation={side}
              interactive={phase === 'solving' && !hoverElsewhere}
              lastMove={lastMove}
              arrows={shownArrows}
              onMove={(uci) => void onMove(uci)}
            />
          </div>
          <div className="controls">
            {phase === 'result' ? (
              <button className="primary" onClick={next}>
                {isLast ? 'Xong' : 'Bài tiếp'} <kbd>Space</kbd>
              </button>
            ) : (
              <button className="primary" disabled>
                {phase === 'judging' ? 'Đang chấm…' : 'Đến lượt bạn'}
              </button>
            )}
            {judged && !verdict.correct && <button onClick={retry}>Thử lại</button>}
            {judged && verdict.best && (
              <button onClick={explainNow} disabled={explain.state === 'streaming'}>
                Giải thích
              </button>
            )}
          </div>
        </section>

        <aside className="sidebar">
          <BoardHoverContext.Provider value={setHover}>
            <div className="feed">
              <div className="drill-progress">
                <span>
                  Bài {index + 1}/{queue.due.length}
                </span>
                <div className="drill-dots">
                  {queue.due.map((q, i) => (
                    <i key={q.id} className={scores[i] === undefined ? (i === index ? 'now' : '') : scores[i] ? 'ok' : 'bad'} />
                  ))}
                </div>
              </div>

              <div className="card drill-prompt">
                <p>
                  Trong ván của bạn, ở đây bạn đã đi <strong className="drill-played">{d.playedSan}</strong>{' '}
                  <span className="grade-badge" style={{ background: grade.color }}>
                    <span className="grade-symbol">{grade.symbol}</span>
                    {grade.label}
                  </span>
                </p>
                <p className="drill-ask">Hãy tìm nước tốt hơn.</p>
              </div>

              {phase === 'judging' && <div className="card drill-wait">Đang chấm nước {verdict?.playedSan}…</div>}

              {judged && (
                <div className={`card drill-verdict ${verdict.correct ? 'ok' : 'bad'}`}>
                  <div className="drill-verdict-title">{verdict.correct ? 'Đúng' : 'Chưa đúng'}</div>
                  <p>
                    {verdict.sameMistake
                      ? `${verdict.playedSan} chính là nước bạn đã đi trong ván.`
                      : verdict.best && verdict.best.uci === verdict.playedUci
                        ? `${verdict.playedSan} là nước tốt nhất.`
                        : verdict.correct
                          ? `${verdict.playedSan} gần tốt bằng nước tốt nhất.`
                          : `${verdict.playedSan} vẫn để mất cơ hội thắng.`}
                  </p>
                  <div className="drill-compare">
                    <div>
                      <div className="num">{Math.round(verdict.winPlayed)}%</div>
                      <div className="cap">Nước của bạn: <b className="drill-san">{verdict.playedSan}</b></div>
                    </div>
                    {verdict.best && (
                      <div>
                        <div className="num">{Math.round(verdict.winBest)}%</div>
                        <div className="cap">Tốt nhất: <b className="drill-san">{verdict.best.san}</b></div>
                      </div>
                    )}
                  </div>
                  {verdict.best && verdict.best.pv.length > 1 && (
                    <CoachText text={`**Biến chính:** ${verdict.best.pv.join(' ')}`} allowed={null} refs={refs} streaming={false} />
                  )}
                  {d.concepts.length > 0 && (
                    <div className="concepts">
                      {d.concepts.map((id) => {
                        const c = conceptById(id);
                        return c ? (
                          <span key={id} className="concept" title={c.principle}>
                            {c.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                  {dueAt && (
                    <p className="drill-due">{scores[index] ? `Sẽ ôn lại ${whenText(dueAt)}.` : `Sẽ hỏi lại ${whenText(dueAt)}.`}</p>
                  )}
                  {saveError && <p className="drill-due drill-save-error">Không lưu được kết quả bài này.</p>}
                </div>
              )}

              {explain.state !== 'idle' && (
                <div className="card qa-card">
                  <CoachText text={explain.text} allowed={null} refs={refs} streaming={explain.state === 'streaming'} />
                </div>
              )}
            </div>
          </BoardHoverContext.Provider>
        </aside>
      </main>
    </div>
  );
}

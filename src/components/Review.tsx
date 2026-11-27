// Review of a saved game: the winning-chances graph, every move with its grade and the coach's
// comment, and the key moments to jump to.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from './Board.tsx';
import { BoardHoverContext, CoachText, type BoardHover } from './CoachPanel.tsx';
import { GRADE_INFO } from '../core/grade.ts';
import { conceptById } from '../core/concepts.ts';
import { refsFromFen } from '../core/refs.ts';
import { getGame } from '../api.ts';
import type { Grade, SavedGame, SavedMove } from '../core/types.ts';

interface Step extends SavedMove {
  fenBefore: string;
  fenAfter: string;
}

const BAD: Grade[] = ['inaccuracy', 'mistake', 'blunder'];
const RESULT_LABEL: Record<string, string> = { win: 'Bạn thắng', loss: 'Bạn thua', draw: 'Hoà', unfinished: 'Ván dở dang' };

/** Rebuilds every position of the game. Falls back to the PGN for games saved without moves. */
function buildSteps(game: SavedGame): Step[] {
  const board = new Chess();
  const steps: Step[] = [];
  let source: SavedMove[] | null = game.moves?.length ? game.moves : null;
  if (!source) {
    const fromPgn = new Chess();
    try {
      fromPgn.loadPgn(game.pgn);
    } catch {
      return [];
    }
    source = fromPgn.history({ verbose: true }).map((m, i) => ({
      ply: i,
      san: m.san,
      uci: m.from + m.to + (m.promotion ?? ''),
      isPlayer: m.color === game.playerColor,
      playerWin: null,
      grade: null,
      winDrop: null,
      bestSan: null,
      bestUci: null,
      coachText: '',
      concepts: [],
    }));
  }
  for (const m of source) {
    const fenBefore = board.fen();
    try {
      board.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] });
    } catch {
      break;
    }
    steps.push({ ...m, fenBefore, fenAfter: board.fen() });
  }
  return steps;
}

function Graph({ steps, index, onPick }: { steps: Step[]; index: number; onPick: (i: number) => void }) {
  const W = 600;
  const H = 120;
  const n = steps.length;
  // Winning chances after each move; unknown values carry the previous one forward.
  const values: number[] = [];
  let prev = 50;
  for (const s of steps) {
    prev = s.playerWin ?? prev;
    values.push(prev);
  }
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / 100) * H;
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(n - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
  const ref = useRef<SVGSVGElement>(null);
  const pick = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || n === 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    onPick(Math.round(ratio * (n - 1)) + 1);
  };
  return (
    <svg
      ref={ref}
      className="review-graph"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Đồ thị cơ hội thắng của bạn theo từng nước"
      onClick={(e) => pick(e.clientX)}
    >
      <path className="graph-area" d={area} />
      <line className="graph-mid" x1="0" x2={W} y1={H / 2} y2={H / 2} />
      <path className="graph-line" d={line} />
      {steps.map((s, i) =>
        s.isPlayer && s.grade && (BAD.includes(s.grade) || s.grade === 'brilliant') ? (
          <circle key={i} className="graph-dot" cx={x(i)} cy={y(values[i])} r={s.grade === 'inaccuracy' ? 3 : 4.5} fill={GRADE_INFO[s.grade].color}>
            <title>{`${Math.floor(s.ply / 2) + 1}${s.ply % 2 === 0 ? '.' : '…'} ${s.san} — ${GRADE_INFO[s.grade].label}`}</title>
          </circle>
        ) : null,
      )}
      {index > 0 && <line className="graph-cursor" x1={x(index - 1)} x2={x(index - 1)} y1="0" y2={H} />}
    </svg>
  );
}

export function Review({ gameId, onExit }: { gameId: string; onExit: () => void }) {
  const [game, setGame] = useState<SavedGame | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** 0 = starting position, k = after the k-th move. */
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState<BoardHover | null>(null);
  const listEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    getGame(gameId).then(
      (g) => alive && setGame(g),
      () => alive && setError('Không tải được ván này. Server đã chạy chưa (npm run dev)?'),
    );
    return () => {
      alive = false;
    };
  }, [gameId]);

  const steps = useMemo(() => (game ? buildSteps(game) : []), [game]);
  const hasEvals = steps.some((s) => s.playerWin !== null);

  // Open on the first key moment so the screen starts with something to learn from.
  useEffect(() => {
    setIndex(steps.length ? steps.length : 0);
  }, [steps]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if (e.key === 'ArrowRight') setIndex((i) => Math.min(steps.length, i + 1));
      else if (e.key === 'Home') setIndex(0);
      else if (e.key === 'End') setIndex(steps.length);
      else if (e.key === 'Escape') onExit();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit, steps.length]);

  useEffect(() => {
    setHover(null);
    listEl.current?.querySelector('.move-cell.active')?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const step = index > 0 ? steps[index - 1] : null;
  const baseFen = step ? step.fenAfter : new Chess().fen();
  const hoverElsewhere = !!hover?.fen && hover.fen !== baseFen;
  const refs = useMemo(() => (step ? refsFromFen(step.fenBefore, step.bestSan ? [[step.bestSan]] : []) : null), [step]);

  const arrows = useMemo<Arrow[]>(() => {
    if (hover && hoverElsewhere) return hover.arrows;
    const out: Arrow[] = [];
    if (step?.isPlayer && step.bestUci) out.push({ from: step.bestUci.slice(0, 2), to: step.bestUci.slice(2, 4), brush: 'green' });
    return hover ? [...out, ...hover.arrows] : out;
  }, [hover, hoverElsewhere, step]);

  const lastMove = useMemo<[string, string] | null>(
    () => (step && !hoverElsewhere ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] : null),
    [hoverElsewhere, step],
  );

  const keyMoments = useMemo(
    () =>
      steps
        .filter((s) => s.isPlayer && s.grade && BAD.includes(s.grade) && s.grade !== 'inaccuracy')
        .sort((a, b) => (b.winDrop ?? 0) - (a.winDrop ?? 0))
        .slice(0, 6)
        .sort((a, b) => a.ply - b.ply),
    [steps],
  );

  if (error || !game) {
    return (
      <div className="app">
        <header className="topbar">
          <div className="brand">Chess Learn AI</div>
          <div className="opponent">Xem lại ván</div>
        </header>
        <main className="review-empty">
          {error ? <div className="error">{error}</div> : <div className="empty">Đang tải ván…</div>}
          <button onClick={onExit}>Quay lại</button>
        </main>
      </div>
    );
  }

  const pairs: Step[][] = [];
  for (const s of steps) {
    if (s.ply % 2 === 0 || pairs.length === 0) pairs.push([s]);
    else pairs[pairs.length - 1].push(s);
  }
  const playerWin = step?.playerWin ?? (index === 0 ? 50 : ([...steps.slice(0, index)].reverse().find((s) => s.playerWin !== null)?.playerWin ?? 50));
  const moveLabel = (s: Step) => `${Math.floor(s.ply / 2) + 1}${s.ply % 2 === 0 ? '.' : '…'} ${s.san}`;
  const date = new Date(game.endedAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Chess Learn AI</div>
        <div className="opponent">
          Xem lại ván · <b>{RESULT_LABEL[game.result]}</b> · bot ~{game.botElo} Elo · {date}
        </div>
        <div className="status">← → để lùi / tiến từng nước</div>
      </header>

      <main className="layout">
        <section className="board-col">
          <div className="board-row">
            {hasEvals && (
              <div className={`evalbar side-${game.playerColor}`} title={`Cơ hội thắng của bạn: ${Math.round(playerWin)}%`}>
                <div className="evalbar-fill" style={{ height: `${playerWin}%` }} />
                <span className="evalbar-num">{Math.round(playerWin)}%</span>
              </div>
            )}
            <Board
              fen={hoverElsewhere ? hover!.fen! : baseFen}
              orientation={game.playerColor}
              interactive={false}
              lastMove={lastMove}
              arrows={arrows}
              onMove={() => undefined}
            />
          </div>

          <div className="controls">
            <button onClick={() => setIndex(0)} disabled={index === 0} title="Về đầu ván">
              ⏮
            </button>
            <button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} title="Lùi một nước (←)">
              ◀
            </button>
            <button onClick={() => setIndex((i) => Math.min(steps.length, i + 1))} disabled={index >= steps.length} title="Tiến một nước (→)">
              ▶
            </button>
            <button onClick={() => setIndex(steps.length)} disabled={index >= steps.length} title="Tới cuối ván">
              ⏭
            </button>
            <button className="primary review-back" onClick={onExit}>
              Quay lại
            </button>
          </div>

          <div className="movelist" ref={listEl}>
            {pairs.map((pair, i) => (
              <div key={i} className="move-row">
                <span className="move-no">{Math.floor(pair[0].ply / 2) + 1}.</span>
                {pair[0].ply % 2 === 1 && <span className="move-cell empty">…</span>}
                {pair.map((s) => {
                  const g = s.grade && s.isPlayer ? GRADE_INFO[s.grade] : null;
                  return (
                    <button key={s.ply} className={`move-cell ${index === s.ply + 1 ? 'active' : ''}`} onClick={() => setIndex(s.ply + 1)}>
                      {s.san}
                      {g && (
                        <span className="move-grade" style={{ color: g.color }}>
                          {g.symbol}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <aside className="sidebar">
          <BoardHoverContext.Provider value={setHover}>
            <div className="feed review-feed">
              <div className="card review-head">
                <div className="summary-stats">
                  <div>
                    <div className="num">{Math.round(game.accuracy)}%</div>
                    <div className="cap">Độ chính xác</div>
                  </div>
                  <div>
                    <div className="num">{game.rated === false || !game.estimatedElo ? '—' : `~${game.estimatedElo}`}</div>
                    <div className="cap">Elo ước lượng</div>
                  </div>
                </div>
                {hasEvals ? (
                  <>
                    <div className="cap">Cơ hội thắng của bạn qua từng nước — bấm vào đồ thị để nhảy tới nước đó</div>
                    <Graph steps={steps} index={index} onPick={setIndex} />
                  </>
                ) : (
                  <p className="note">Ván này được lưu trước khi có tính năng xem lại nên không có đồ thị và nhận xét từng nước.</p>
                )}
              </div>

              {keyMoments.length > 0 && (
                <div className="card">
                  <div className="who">Thời điểm then chốt</div>
                  <div className="key-moments">
                    {keyMoments.map((s) => (
                      <button key={s.ply} className={index === s.ply + 1 ? 'selected' : ''} onClick={() => setIndex(s.ply + 1)}>
                        <span style={{ color: GRADE_INFO[s.grade!].color }}>{GRADE_INFO[s.grade!].symbol}</span> {moveLabel(s)}
                        <small>−{Math.round(s.winDrop ?? 0)}%</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step ? (
                <div className={`card move-card latest ${step.isPlayer ? 'mine' : 'theirs'}`} key={step.ply}>
                  <div className="card-head">
                    <div className="move-title">
                      <span className="who">{step.isPlayer ? 'Bạn' : 'Đối thủ'}</span>
                      <span className="san">{moveLabel(step)}</span>
                    </div>
                    {step.grade && (
                      <span className={`grade-badge grade-${step.grade}`} style={{ background: GRADE_INFO[step.grade].color }}>
                        <span className="grade-symbol">{GRADE_INFO[step.grade].symbol}</span>
                        {GRADE_INFO[step.grade].label}
                      </span>
                    )}
                  </div>
                  {step.playerWin !== null && (
                    <div className="card-meta">
                      <span>
                        Cơ hội thắng của bạn sau nước này: <b>{Math.round(step.playerWin)}%</b>
                      </span>
                      {step.isPlayer && step.bestSan && (
                        <span className="best">
                          Tốt hơn: <b>{step.bestSan}</b>
                        </span>
                      )}
                    </div>
                  )}
                  {step.coachText ? (
                    <CoachText text={step.coachText} allowed={null} refs={refs} streaming={false} />
                  ) : (
                    <p className="note">Không có nhận xét được lưu cho nước này.</p>
                  )}
                  {step.concepts.length > 0 && (
                    <div className="concepts">
                      {step.concepts.map((id) => {
                        const c = conceptById(id);
                        return c ? (
                          <span key={id} className="concept" title={c.principle}>
                            {c.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="empty">Thế cờ ban đầu. Nhấn → hoặc bấm một nước để bắt đầu xem lại.</div>
              )}
            </div>
          </BoardHoverContext.Provider>
        </aside>
      </main>
    </div>
  );
}

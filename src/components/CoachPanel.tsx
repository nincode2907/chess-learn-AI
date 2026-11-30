import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { AssessmentCard, type AssessmentView } from './AssessmentCard.tsx';
import type { Grade, MoveBrief } from '../core/types.ts';
import { GRADE_INFO } from '../core/grade.ts';
import { allowedSans } from '../core/brief.ts';
import { lessonForConcept } from '../guide/index.ts';
import { quickNote } from '../core/quick.ts';
import { conceptById } from '../core/concepts.ts';
import { refsFromBrief, refsFromFen, resolveToken, type Resolved, type TextRefs } from '../core/refs.ts';
import type { Arrow } from './Board.tsx';

/** What the board should show while the pointer rests on a move or square in the coach's text. */
export interface BoardHover {
  /** Position to show, or null to keep the current one. */
  fen: string | null;
  arrows: Arrow[];
}

export const BoardHoverContext = createContext<(h: BoardHover | null) => void>(() => undefined);

/** Opens the handbook at a lesson (null: where the reader left off). */
export const OpenGuideContext = createContext<(lessonId: string | null) => void>(() => undefined);

export type StreamState = 'idle' | 'streaming' | 'done' | 'error';

export interface MoveRecord {
  ply: number;
  color: 'w' | 'b';
  isPlayer: boolean;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  /** UCI of the engine's best move before this move (for the arrow). */
  bestUci: string | null;
  brief: MoveBrief | null;
  coachText: string;
  coachState: StreamState;
  coachError: string | null;
  moreText: string;
  moreState: StreamState;
  concepts: string[];
}

export type FeedItem =
  | { id: number; kind: 'move'; ply: number }
  | { id: number; kind: 'qa'; question: string; text: string; state: StreamState; fen?: string; pvs?: string[][] }
  | { id: number; kind: 'hint'; level: number; text: string; state: StreamState; fen?: string; pvs?: string[][] }
  | { id: number; kind: 'summary'; text: string; state: StreamState; stats: SummaryStats };

export interface SummaryStats {
  resultText: string;
  accuracy: number;
  /** Null when the game was too short to say anything. */
  estimatedElo: number | null;
  counts: Record<Grade, number>;
  /** Exam games only: the personal assessment and how it compares with earlier exam games. */
  assessment?: AssessmentView;
}

const SAN_RE = /^(?:O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?)[+#]?$/;
/** Moves and square names, not glued to other letters or digits. */
const TOKEN_RE = /(?<![A-Za-z0-9À-ỹ])(?:O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][1-8](?:=[QRBN])?[+#]?)(?![A-Za-z0-9À-ỹ])/g;

export function stripConcepts(text: string): string {
  return text.replace(/\n?\s*CONCEPTS:[^\n]*\s*$/i, '').trimEnd();
}

interface TextEnv {
  /** Moves the engine brief mentions; null when there is nothing to check against. */
  allowed: Set<string> | null;
  refs: TextRefs | null;
}

function hoverOf(r: Resolved): BoardHover {
  if (r.kind === 'move') return { fen: r.ref.fen, arrows: [{ from: r.ref.from, to: r.ref.to, brush: 'blue' }] };
  return { fen: r.fen, arrows: [{ from: r.square, brush: 'blue' }] };
}

/** A move or square in the text: resting the pointer on it shows it on the board. */
function BoardRef({ token, target, unverified }: { token: string; target: Resolved | null; unverified: boolean }) {
  const setHover = useContext(BoardHoverContext);
  const cls = ['ref', target?.kind === 'move' ? 'ref-move' : 'ref-square', unverified ? 'unverified' : ''].join(' ').trim();
  if (!target) {
    return (
      <span className="unverified" title="Nước này không có trong dữ liệu engine — chưa được kiểm chứng">
        {token}
      </span>
    );
  }
  return (
    <span
      className={cls}
      title={unverified ? 'Nước này không có trong dữ liệu engine — chưa được kiểm chứng' : undefined}
      onMouseEnter={() => setHover(hoverOf(target))}
      onMouseLeave={() => setHover(null)}
    >
      {token}
    </span>
  );
}

/** Wraps moves and squares so they can be shown on the board, and marks moves the brief never mentioned. */
function withBoardRefs(text: string, env: TextEnv, key: string): ReactNode[] {
  if (!env.allowed && !env.refs) return [text];
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN_RE)) {
    const token = m[0];
    const bare = token.replace(/[+#]+$/, '');
    const unverified = !!env.allowed && SAN_RE.test(token) && !env.allowed.has(token) && !env.allowed.has(bare);
    const target = env.refs ? resolveToken(token, env.refs) : null;
    if (!target && !unverified) continue;
    out.push(text.slice(last, m.index));
    out.push(<BoardRef key={`${key}-${m.index}`} token={token} target={target} unverified={unverified} />);
    last = m.index + token.length;
  }
  out.push(text.slice(last));
  return out;
}

function inline(text: string, env: TextEnv, key: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.flatMap((p, i): ReactNode[] => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
      const inner = p.slice(2, -2);
      const isLabel = /:$/.test(inner);
      return [
        <strong key={`${key}-b${i}`} className={isLabel ? 'label' : 'mv'}>
          {isLabel ? inner : withBoardRefs(inner, env, `${key}-b${i}`)}
        </strong>,
      ];
    }
    return withBoardRefs(p, env, `${key}-t${i}`);
  });
}

export function CoachText({
  text,
  allowed,
  refs = null,
  streaming,
}: {
  text: string;
  allowed: Set<string> | null;
  refs?: TextRefs | null;
  streaming: boolean;
}) {
  const env: TextEnv = { allowed, refs };
  const lines = stripConcepts(text).split('\n');
  const blocks: ReactNode[] = [];
  let list: ReactNode[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={`ul${blocks.length}`}>{list}</ul>);
    list = [];
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    if (/^[-•*]\s+/.test(line)) {
      list.push(<li key={i}>{inline(line.replace(/^[-•*]\s+/, ''), env, `l${i}`)}</li>);
    } else {
      flush();
      blocks.push(<p key={i}>{inline(line, env, `p${i}`)}</p>);
    }
  });
  flush();
  return (
    <div className="coach-text">
      {blocks}
      {streaming && <span className="caret" />}
    </div>
  );
}

function GradeBadge({ grade }: { grade: Grade }) {
  const g = GRADE_INFO[grade];
  return (
    <span className={`grade-badge grade-${grade}`} style={{ background: g.color }}>
      <span className="grade-symbol">{g.symbol}</span>
      {g.label}
    </span>
  );
}

function MoveCard({
  rec,
  latest,
  canExplain,
  detail,
  onExplain,
  onExplainMore,
  onView,
}: {
  rec: MoveRecord;
  latest: boolean;
  canExplain: boolean;
  detail: 'brief' | 'deep' | 'off';
  onExplain: (ply: number) => void;
  onExplainMore: (ply: number) => void;
  onView: (ply: number) => void;
}) {
  const b = rec.brief;
  const allowed = useMemo(() => (b ? allowedSans(b) : null), [b]);
  const refs = useMemo(() => (b ? refsFromBrief(b) : null), [b]);
  const openGuide = useContext(OpenGuideContext);
  const hasCoach = !!rec.coachText || rec.coachState === 'streaming';
  // The logic-built note: always in "Sơ lược", and in "Chuyên sâu" for moves the coach never covered.
  const quick = useMemo(() => (b && (detail === 'brief' || !hasCoach) ? quickNote(b) : ''), [b, detail, hasCoach]);
  const moveNo = Math.floor(rec.ply / 2) + 1;
  const title = `${moveNo}${rec.color === 'w' ? '.' : '…'} ${rec.san}`;
  return (
    <div className={`card move-card ${rec.isPlayer ? 'mine' : 'theirs'} ${latest ? 'latest' : ''}`}>
      <div className="card-head">
        <button className="move-title" onClick={() => onView(rec.ply)} title="Xem thế cờ này trên bàn">
          <span className="who">{rec.isPlayer ? 'Bạn' : 'Đối thủ'}</span>
          <span className="san">{title}</span>
        </button>
        {b ? <GradeBadge grade={b.grade.grade} /> : <span className="pending">Đang chấm…</span>}
      </div>
      {b && (
        <div className="card-meta">
          <span>
            Cơ hội thắng của {rec.isPlayer ? 'bạn' : 'đối thủ'}: {Math.round(b.grade.winBefore)}% → <b>{Math.round(b.grade.winAfter)}%</b>
          </span>
          {rec.isPlayer && b.best && !quick && (
            <span className="best">
              Tốt hơn: <b>{b.best.san}</b>
            </span>
          )}
        </div>
      )}
      {quick && (
        <div className="quick">
          <CoachText text={quick} allowed={null} refs={refs} streaming={false} />
        </div>
      )}
      {rec.coachError && <div className="error">{rec.coachError}</div>}
      {(rec.coachText || rec.coachState === 'streaming') && (
        <CoachText text={rec.coachText} allowed={allowed} refs={refs} streaming={rec.coachState === 'streaming'} />
      )}
      {rec.concepts.length > 0 && (
        <div className="concepts">
          {rec.concepts.map((id) => {
            const c = conceptById(id);
            if (!c) return null;
            const lesson = lessonForConcept(id);
            return lesson ? (
              <button key={id} className="concept" title={`${c.principle} — bấm để mở bài trong cẩm nang`} onClick={() => openGuide(lesson)}>
                {c.name}
              </button>
            ) : (
              <span key={id} className="concept" title={c.principle}>
                {c.name}
              </span>
            );
          })}
        </div>
      )}
      {(rec.moreText || rec.moreState === 'streaming') && (
        <div className="more">
          <CoachText text={rec.moreText} allowed={allowed} refs={refs} streaming={rec.moreState === 'streaming'} />
        </div>
      )}
      {canExplain && b && !b.gameOver && (rec.coachState === 'idle' || rec.coachState === 'error') && (
        <button className="link" onClick={() => onExplain(rec.ply)}>
          Giải thích bằng AI
        </button>
      )}
      {canExplain && b && rec.coachState === 'done' && rec.moreState === 'idle' && (
        <button className="link" onClick={() => onExplainMore(rec.ply)}>
          Giải thích thêm
        </button>
      )}
    </div>
  );
}

const COUNT_ORDER: Grade[] = ['brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'];

export function CoachPanel({
  feed,
  records,
  canExplain,
  detail,
  onExplain,
  onExplainMore,
  onView,
}: {
  feed: FeedItem[];
  records: MoveRecord[];
  canExplain: boolean;
  detail: 'brief' | 'deep' | 'off';
  onExplain: (ply: number) => void;
  onExplainMore: (ply: number) => void;
  onView: (ply: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** True while the reader is at the bottom: new text keeps the view pinned there. */
  const stuck = useRef(true);
  const toBottom = () => {
    const el = root.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  // A new card always scrolls into view.
  useEffect(() => {
    stuck.current = true;
    toBottom();
  }, [feed.length]);

  // Cards keep growing after they appear (the grade arrives, the note is built, the coach streams),
  // so follow every size change instead of scrolling once to a height that is about to change.
  const sig = feed.length + ':' + records.length;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (stuck.current) toBottom();
    });
    for (const child of Array.from(el.children)) ro.observe(child);
    return () => ro.disconnect();
  }, [sig]);

  const lastMoveId = [...feed].reverse().find((f) => f.kind === 'move')?.id;

  return (
    <div
      className="feed"
      ref={root}
      onScroll={(e) => {
        const el = e.currentTarget;
        stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
    >
      {detail === 'off' && !feed.some((i) => i.kind !== 'move') && (
        <div className="empty">Đang tắt phân tích: không chấm điểm hay nhận xét trong lúc chơi. Cuối ván vẫn có tổng kết, và ván vẫn được lưu để xem lại. Bật lại Sơ lược / Chuyên sâu bất cứ lúc nào, các nước đã đi sẽ hiện nhận xét.</div>
      )}
      {detail !== 'off' && feed.length === 0 && (
        <div className="empty">
          Hãy đi nước đầu tiên. Mỗi nước của bạn sẽ được chấm và nhận xét ở đây. Đổi Sơ lược / Chuyên sâu ở góc trên để chọn mức phân tích.
        </div>
      )}
      {feed.map((item) => {
        if (item.kind === 'move') {
          const rec = records[item.ply];
          if (!rec || detail === 'off') return null;
          return (
            <MoveCard
              key={item.id}
              rec={rec}
              latest={item.id === lastMoveId}
              canExplain={canExplain}
              detail={detail}
              onExplain={onExplain}
              onExplainMore={onExplainMore}
              onView={onView}
            />
          );
        }
        if (item.kind === 'qa') {
          return (
            <div key={item.id} className="card qa-card">
              <div className="question">{item.question}</div>
              <CoachText text={item.text} allowed={null} refs={item.fen ? refsFromFen(item.fen, item.pvs) : null} streaming={item.state === 'streaming'} />
            </div>
          );
        }
        if (item.kind === 'hint') {
          return (
            <div key={item.id} className="card hint-card">
              <div className="card-head">
                <span className="who">Gợi ý {item.level}/4</span>
              </div>
              <CoachText text={item.text} allowed={null} refs={item.fen ? refsFromFen(item.fen, item.pvs) : null} streaming={item.state === 'streaming'} />
            </div>
          );
        }
        return (
          <div key={item.id} className="card summary-card">
            <div className="summary-title">{item.stats.resultText}</div>
            <div className="summary-stats">
              <div>
                <div className="num">{Math.round(item.stats.accuracy)}%</div>
                <div className="cap">Độ chính xác</div>
              </div>
              <div>
                <div className="num" title={item.stats.estimatedElo === null ? 'Ván quá ngắn để ước lượng (cần ít nhất 10 nước của bạn)' : undefined}>
                  {item.stats.estimatedElo === null ? '—' : `~${item.stats.estimatedElo}`}
                </div>
                <div className="cap">Elo ước lượng ván này</div>
              </div>
            </div>
            <div className="summary-counts">
              {COUNT_ORDER.filter((g) => item.stats.counts[g] > 0).map((g) => (
                <span key={g} className="count" style={{ borderColor: GRADE_INFO[g].color }}>
                  <b style={{ color: GRADE_INFO[g].color }}>{item.stats.counts[g]}</b> {GRADE_INFO[g].label}
                </span>
              ))}
            </div>
            {item.stats.assessment && <AssessmentCard view={item.stats.assessment} />}
            <CoachText text={item.text} allowed={null} streaming={item.state === 'streaming'} />
          </div>
        );
      })}
    </div>
  );
}

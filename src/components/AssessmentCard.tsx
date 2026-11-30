import { Fragment, useEffect, useRef, useState } from 'react';
import { CRITERIA, type AssessmentComparison } from '../core/assessment.ts';
import { resetCoach, streamCoach } from '../api.ts';
import type { Assessment, AssessmentCriterion, ProviderId, SavedGame } from '../core/types.ts';

export interface AssessmentView {
  current: Assessment;
  comparison: AssessmentComparison;
  botElo: number;
  result: SavedGame['result'];
  provider: ProviderId;
  model: string;
  sessionId: string;
}

function Delta({ now, then, title }: { now: number | null; then: number | null | undefined; title: string }) {
  if (now === null || then === null || then === undefined) return <span className="as-delta none" title={title}>–</span>;
  const d = now - then;
  if (Math.abs(d) < 1) return <span className="as-delta flat" title={title}>＝</span>;
  return (
    <span className={`as-delta ${d > 0 ? 'up' : 'down'}`} title={title}>
      {d > 0 ? '▲' : '▼'}
      {Math.abs(Math.round(d))}
    </span>
  );
}

/** Plain text with **bold** turned into <b>; nothing else is interpreted. */
function Bold({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

const NAME = Object.fromEntries(CRITERIA.map((c) => [c.id, c.label])) as Record<AssessmentCriterion, string>;

/** Six scores of an exam game, set against the previous exam game and the recent average. */
export function AssessmentCard({ view }: { view: AssessmentView }) {
  const { current, comparison: cmp } = view;
  const [comment, setComment] = useState<{ text: string; state: 'idle' | 'streaming' | 'done' | 'error' }>({ text: '', state: 'idle' });
  const abort = useRef<AbortController | null>(null);
  const session = `${view.sessionId}-assess`;

  useEffect(
    () => () => {
      abort.current?.abort();
      resetCoach(session);
    },
    [session],
  );

  const ask = () => {
    abort.current?.abort();
    const c = new AbortController();
    abort.current = c;
    let acc = '';
    setComment({ text: '', state: 'streaming' });
    void streamCoach(
      {
        type: 'assessment',
        sessionId: session,
        provider: view.provider,
        model: view.model,
        assessment: {
          botElo: view.botElo,
          result: view.result,
          scores: current.scores,
          detail: current.detail,
          previous: cmp.previous?.assessment.scores ?? null,
          average: cmp.average,
          averageOf: cmp.averageOf,
          differentBot: cmp.differentBot,
        },
      },
      (e) => {
        if (c.signal.aborted) return;
        if (e.type === 'delta') {
          acc += e.text;
          setComment({ text: acc, state: 'streaming' });
        } else if (e.type === 'done') setComment({ text: e.text || acc, state: 'done' });
        else setComment({ text: acc ? `${acc}\n${e.message}` : e.message, state: 'error' });
      },
      c.signal,
    ).catch(() => undefined);
  };

  const first = !cmp.previous;
  return (
    <div className="card assess-card">
      <div className="assess-title">Đánh giá ván thi đấu</div>
      <div className="as-head">
        <span />
        <span>Ván này</span>
        <span title="So với ván thi đấu trước">Trước</span>
        <span title={`So với trung bình ${cmp.averageOf} ván thi đấu trước`}>TB{cmp.averageOf ? ` ${cmp.averageOf}` : ''}</span>
      </div>
      {CRITERIA.map((c) => {
        const v = current.scores[c.id];
        return (
          <div key={c.id} className="as-row" title={c.hint}>
            <div className="as-name">{c.label}</div>
            <div className="as-score">{v === null ? '—' : v}</div>
            <Delta now={v} then={cmp.previous?.assessment.scores[c.id]} title="So với ván thi đấu trước" />
            <Delta now={v} then={cmp.average?.[c.id]} title="So với trung bình các ván thi đấu trước" />
            <div className="as-bar" aria-hidden="true">
              {v !== null && <i style={{ width: `${v}%` }} />}
              {cmp.average?.[c.id] != null && <b style={{ left: `${cmp.average[c.id]}%` }} />}
            </div>
            <div className="as-detail">{v === null ? 'chưa đủ dữ liệu trong ván này' : current.detail[c.id]}</div>
          </div>
        );
      })}
      {first ? (
        <p className="as-note">Đây là ván thi đấu đầu tiên có đánh giá nên chưa so sánh được. Từ ván sau sẽ hiện mức tăng/giảm.</p>
      ) : (
        <>
          {(cmp.best || cmp.worst) && (
            <p className="as-note">
              {cmp.best && (
                <span className="up">
                  Tiến nhất: <b>{NAME[cmp.best]}</b>.{' '}
                </span>
              )}
              {cmp.worst && (
                <span className="down">
                  Tụt nhất: <b>{NAME[cmp.worst]}</b>.
                </span>
              )}
            </p>
          )}
          {cmp.differentBot && <p className="as-note dim">Ván trước đấu bot khác level, so sánh chỉ mang tính tham khảo.</p>}
        </>
      )}
      {comment.state === 'idle' ? (
        <button className="secondary as-ask" onClick={ask}>
          Nhận xét bằng AI
        </button>
      ) : (
        <div className={`as-comment ${comment.state}`}>{comment.text ? <Bold text={comment.text} /> : 'Đang viết…'}</div>
      )}
    </div>
  );
}

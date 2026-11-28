import { useEffect, useState, type CSSProperties } from 'react';
import { LEVELS } from '../core/bot.ts';
import { lessonForConcept } from '../guide/index.ts';
import { sharedMaia } from '../core/maia.ts';
import { conceptById } from '../core/concepts.ts';
import { getDrills, getProfile, getProviders } from '../api.ts';
import type { DrillQueue, Profile, ProviderId, ProviderStatus } from '../core/types.ts';

export interface Settings {
  color: 'w' | 'b' | 'random';
  level: number;
  mode: 'learn' | 'exam';
  provider: ProviderId;
  model: string;
  /** Sidebar analysis: short logic-built notes, or the AI coach on every move. */
  detail: 'brief' | 'deep';
}

const KEY = 'chess-learn-ai.settings';
const DEFAULTS: Settings = { color: 'w', level: 1, mode: 'learn', provider: 'claude', model: 'sonnet', detail: 'brief' };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private window: settings just don't persist
  }
}

const EMPTY_RECORD = { wins: 0, losses: 0, draws: 0 };
function record(profile: Profile | null, botElo: number) {
  return profile?.byBot.find((r) => r.botElo === botElo) ?? EMPTY_RECORD;
}

const RESULT_LABEL: Record<string, string> = { win: 'Thắng', loss: 'Thua', draw: 'Hoà', unfinished: 'Dở dang' };

export function Setup({
  initial,
  onStart,
  onReview,
  onDrills,
  onGuide,
}: {
  initial: Settings;
  onStart: (s: Settings) => void;
  onReview: (gameId: string) => void;
  onDrills: () => void;
  onGuide: (lessonId?: string | null) => void;
}) {
  const [drills, setDrills] = useState<DrillQueue | null>(null);
  const [s, setS] = useState<Settings>(initial);
  const [providers, setProviders] = useState<ProviderStatus[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [serverDown, setServerDown] = useState(false);
  const [maiaDown, setMaiaDown] = useState(false);

  useEffect(() => {
    getProviders().then(setProviders, () => setServerDown(true));
    getProfile().then(setProfile, () => undefined);
    getDrills(1).then(setDrills, () => undefined);
    void sharedMaia().ready.then((ok) => setMaiaDown(!ok));
  }, []);

  const current = providers?.find((p) => p.id === s.provider);

  return (
    <>
      <div className="lobby-bg" aria-hidden="true">
        <div className="lobby-board" />
        <span className="lobby-piece p1">♞</span>
        <span className="lobby-piece p2">♛</span>
        <span className="lobby-piece p3">♜</span>
      </div>
    <div className="setup">
      <div className="setup-main">
        <header className="brand-head">
          <img src="/favicon.svg" alt="" className="brand-mark" />
          <div>
            <h1>Chess Learn AI</h1>
            <div className="brand-sub">Học cờ qua từng nước đi</div>
          </div>
          <button className="book-btn" onClick={() => onGuide()} title="Cách chơi, mẹo, chiến thuật, chiến lược, tàn cuộc — có ví dụ trên bàn cờ">
            Cẩm nang
          </button>
        </header>

        <h2>Đối thủ</h2>
        <div className="levels">
          {LEVELS.map((l) => {
            const r = record(profile, l.elo);
            const total = r.wins + r.losses + r.draws;
            return (
              <button
                key={l.level}
                className={`level ${s.level === l.level ? 'selected' : ''}`}
                style={{ '--hue': String(120 - ((l.level - 1) / 8) * 120) } as CSSProperties}
                onClick={() => setS((p) => ({ ...p, level: l.level }))}
                title={total ? `${r.wins} thắng · ${r.losses} thua · ${r.draws} hoà` : 'Chưa đấu với bot này'}
              >
                <span className="level-top">
                  <span className="level-no">Level {l.level}</span>
                  <span className="level-rec">
                    {total === 0 ? (
                      <span className="rec-none">chưa đấu</span>
                    ) : (
                      <>
                        <span className="rec-score">
                          <b className="w">{r.wins}</b>
                          <i>–</i>
                          <b className="l">{r.losses}</b>
                        </span>
                        <span className="rec-rate">{Math.round((r.wins / total) * 100)}%</span>
                      </>
                    )}
                  </span>
                </span>
                <span className="level-elo">{l.elo}</span>
                <span className="level-name">{l.name}</span>
              </button>
            );
          })}
        </div>
        {maiaDown && <p className="note">Chưa nạp được Maia nên level 1–4 đang tạm dùng Stockfish — chạy `npm run setup` rồi tải lại trang.</p>}

        <div className="setup-row">
          <div>
            <h2>Bạn cầm quân</h2>
            <div className="seg">
              {(['w', 'random', 'b'] as const).map((c) => (
                <button key={c} className={s.color === c ? 'selected' : ''} onClick={() => setS((p) => ({ ...p, color: c }))}>
                  {c === 'w' ? 'Trắng' : c === 'b' ? 'Đen' : 'Ngẫu nhiên'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2>Chế độ</h2>
            <div className="seg">
              <button className={s.mode === 'learn' ? 'selected' : ''} onClick={() => setS((p) => ({ ...p, mode: 'learn' }))} title="Phân tích từng nước, gợi ý, đi lại">
                Học
              </button>
              <button className={s.mode === 'exam' ? 'selected' : ''} onClick={() => setS((p) => ({ ...p, mode: 'exam' }))} title="Không phân tích, không gợi ý, không đi lại; tổng kết cuối ván">
                Thi đấu
              </button>
            </div>
          </div>
          <div>
            <h2>Coach AI</h2>
            <div className="seg">
              <select
                value={s.provider}
                onChange={(e) => {
                  const id = e.target.value as ProviderId;
                  const p = providers?.find((x) => x.id === id);
                  setS((prev) => ({ ...prev, provider: id, model: p?.models[0]?.id ?? '' }));
                }}
              >
                {(providers ?? [{ id: 'claude', available: true, models: [] } as ProviderStatus]).map((p) => (
                  <option key={p.id} value={p.id} disabled={!p.available}>
                    {p.id === 'claude' ? 'Claude' : 'Codex'}
                    {p.available ? '' : ' (chưa cài)'}
                  </option>
                ))}
              </select>
              {current && current.models.length > 1 && (
                <select value={s.model} onChange={(e) => setS((p) => ({ ...p, model: e.target.value }))}>
                  {current.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {serverDown && <div className="error">Không kết nối được server coach. Hãy chạy bằng `npm run dev` để có phân tích AI.</div>}

        <div className="start-row">
          <button className="primary big" onClick={() => onStart(s)}>
            Bắt đầu ván
          </button>
          <button className="big secondary" onClick={onDrills} disabled={!drills || drills.total === 0} title="Giải lại những thế cờ bạn từng đi sai, ôn theo lịch giãn cách">
            Luyện lại sai lầm
            {drills && drills.total > 0 && <span className="due">{drills.dueCount > 0 ? `${drills.dueCount} bài đến hạn` : 'chưa có bài đến hạn'}</span>}
          </button>
        </div>
      </div>

      <div className="setup-side">
        <div className="side-scroll">
        <h2 className="side-title">Hồ sơ của bạn</h2>
        {!profile || (profile.games === 0 && profile.recent.length === 0) ? (
          <p className="note">Chưa có ván nào. Chơi xong ván đầu tiên, Elo ước lượng và các điểm yếu hay gặp sẽ hiện ở đây.</p>
        ) : (
          <>
            <div className="profile-stats">
              <div>
                <div className="num">~{profile.estimatedElo ?? '—'}</div>
                <div className="cap">Elo ước lượng</div>
              </div>
              <div>
                <div className="num">{profile.averageAccuracy !== null ? `${Math.round(profile.averageAccuracy)}%` : '—'}</div>
                <div className="cap">Độ chính xác TB</div>
              </div>
              <div>
                <div className="num">{profile.games}</div>
                <div className="cap">Ván đã chơi</div>
              </div>
            </div>
            <p className="note">Elo là ước lượng thô từ chất lượng nước đi và kết quả với bot, càng nhiều ván càng đáng tin.</p>
            {profile.weaknesses.length > 0 && (
              <>
                <h3>Hay sai nhất</h3>
                <ul className="weak">
                  {profile.weaknesses.map((w) => {
                    const c = conceptById(w.conceptId);
                    const lesson = lessonForConcept(w.conceptId);
                    return (
                      <li key={w.conceptId} title={c?.principle}>
                        {lesson ? (
                          <button className="link weak-link" onClick={() => onGuide(lesson)} title="Mở bài này trong cẩm nang">
                            {c?.name ?? w.conceptId}
                          </button>
                        ) : (
                          <span>{c?.name ?? w.conceptId}</span>
                        )}
                        <b>{w.count}</b>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            <h3>Ván gần đây</h3>
            <ul className="recent">
              {profile.recent.slice(0, 6).map((g) => (
                <li key={g.id}>
                  <button className="recent-game" onClick={() => onReview(g.id)} title="Xem lại ván này">
                    <span>
                      <b className={`res res-${g.result}`}>{RESULT_LABEL[g.result]}</b> · bot {g.botElo}
                    </span>
                    <span>
                      {Math.round(g.accuracy)}%{g.estimatedElo ? ` · ~${g.estimatedElo}` : ''} ›
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        </div>
      </div>
    </div>
    </>
  );
}

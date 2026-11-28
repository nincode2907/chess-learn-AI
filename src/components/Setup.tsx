import { useEffect, useState } from 'react';
import { LEVELS } from '../core/bot.ts';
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

const RESULT_LABEL: Record<string, string> = { win: 'Thắng', loss: 'Thua', draw: 'Hoà', unfinished: 'Dở dang' };

export function Setup({
  initial,
  onStart,
  onReview,
  onDrills,
}: {
  initial: Settings;
  onStart: (s: Settings) => void;
  onReview: (gameId: string) => void;
  onDrills: () => void;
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
    <div className="setup">
      <div className="setup-main">
        <h1>Chess Learn AI</h1>
        <p className="tagline">Chơi với bot, mỗi nước đi được chấm và giải thích ngay — để hiểu thế cờ chứ không phải học thuộc.</p>

        <h2>Đối thủ</h2>
        <div className="levels">
          {LEVELS.map((l) => (
            <button key={l.level} className={`level ${s.level === l.level ? 'selected' : ''}`} onClick={() => setS((p) => ({ ...p, level: l.level }))}>
              <span className="level-no">Level {l.level}</span>
              <span className="level-elo">{l.elo}</span>
              <span className="level-name">{l.name}</span>
            </button>
          ))}
        </div>
        <p className="note">
          Level 1–4 (800–1700) đánh như người thật nhờ Maia-3, mạng học từ ván của người chơi ở đúng mức Elo đó. Level 5–9 là Stockfish.
          {maiaDown && ' Chưa nạp được Maia nên level 1–4 đang tạm dùng Stockfish — chạy `npm run setup` rồi tải lại trang.'}
        </p>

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

        <button className="primary big" onClick={() => onStart(s)}>
          Bắt đầu ván
        </button>
        <button className="big secondary" onClick={onDrills} disabled={!drills || drills.total === 0} title="Giải lại những thế cờ bạn từng đi sai, ôn theo lịch giãn cách">
          Luyện lại sai lầm
          {drills && drills.total > 0 && <span className="due">{drills.dueCount > 0 ? `${drills.dueCount} bài đến hạn` : 'chưa có bài đến hạn'}</span>}
        </button>
      </div>

      <div className="setup-side">
        <h2>Hồ sơ của bạn</h2>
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
                    return (
                      <li key={w.conceptId} title={c?.principle}>
                        <span>{c?.name ?? w.conceptId}</span>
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
                    <span>{RESULT_LABEL[g.result]} · bot {g.botElo}</span>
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
  );
}

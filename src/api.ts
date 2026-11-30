import type { AssessmentHistoryItem, CoachEvent, CoachRequest, DrillQueue, DrillResult, GameListItem, Profile, ProviderStatus, SavedGame } from './core/types.ts';

/** Streams the coach's reply. Resolves when the stream ends; rejects on abort. */
export async function streamCoach(
  req: CoachRequest,
  onEvent: (e: CoachEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw err;
    onEvent({ type: 'error', message: 'Không kết nối được server coach (npm run dev đã chạy chưa?)' });
    return;
  }
  if (!res.ok || !res.body) {
    onEvent({ type: 'error', message: `Server coach trả lỗi ${res.status}` });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let sep: number;
    while ((sep = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, sep);
      buf = buf.slice(sep + 2);
      for (const line of chunk.split('\n')) {
        if (!line.startsWith('data:')) continue;
        try {
          onEvent(JSON.parse(line.slice(5).trim()) as CoachEvent);
        } catch {
          // ignore keep-alives and malformed lines
        }
      }
    }
  }
}

export async function getProviders(): Promise<ProviderStatus[]> {
  const res = await fetch('/api/providers');
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export async function saveGame(game: SavedGame): Promise<void> {
  await fetch('/api/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(game),
  });
}

export async function getProfile(): Promise<Profile> {
  const res = await fetch('/api/profile');
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function resetCoach(sessionId: string): void {
  void fetch('/api/coach/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  }).catch(() => undefined);
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function listGames(limit = 30): Promise<GameListItem[]> {
  return getJson(`/api/games?limit=${limit}`);
}

export function getGame(id: string): Promise<SavedGame> {
  return getJson(`/api/games/${encodeURIComponent(id)}`);
}

export function getDrills(limit = 10): Promise<DrillQueue> {
  return getJson(`/api/drills?limit=${limit}`);
}

export async function sendDrillResult(id: number, correct: boolean): Promise<DrillResult> {
  const res = await fetch(`/api/drills/${id}/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correct }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function getAssessments(limit = 10): Promise<AssessmentHistoryItem[]> {
  return getJson(`/api/assessments?limit=${limit}`);
}

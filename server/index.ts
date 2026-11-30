// Local-only HTTP server: the coach (SSE), saved games and the player's profile.
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ASSESS_PROMPT, GUIDE_PROMPT, SYSTEM_PROMPT, buildUserMessage, parseReply, tidy, visiblePart, wantsConcepts } from './coach.ts';
import { closeDb, getAssessments, getDrills, getGame, getProfile, listGames, recordDrillResult, saveGame } from './db.ts';
import { ClaudeProvider, CodexProvider, createProviders, onPath } from './providers.ts';
import type { CoachEvent, CoachRequest, ProviderStatus, SavedGame } from '../src/core/types.ts';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 8787;
const MAX_BODY = 1024 * 1024;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const providers = createProviders();

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Only this machine's own pages may call the API (blocks other sites and DNS rebinding). */
function isLocal(req: IncomingMessage): boolean {
  const host = (req.headers.host ?? '').replace(/:\d+$/, '');
  if (!LOCAL_HOSTS.has(host)) return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const u = new URL(origin);
    return u.protocol === 'http:' && LOCAL_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function json(res: ServerResponse, status: number, body: unknown): void {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(data);
}

function readJson(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new HttpError(413, 'Dữ liệu gửi lên quá lớn.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new HttpError(400, 'JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function providerStatus(): ProviderStatus[] {
  return [
    {
      id: 'claude',
      available: onPath('claude'),
      models: [
        { id: 'sonnet', label: 'Sonnet – nhanh' },
        { id: 'haiku', label: 'Haiku – nhanh nhất' },
        { id: 'opus', label: 'Opus – sâu hơn, chậm hơn' },
      ],
    },
    {
      id: 'codex',
      available: onPath('codex'),
      models: [
        { id: 'gpt-6-luna', label: 'GPT-6 Luna – nhanh' },
        { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra – cân bằng' },
        { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol – sâu hơn' },
      ],
    },
  ];
}

const COACH_TYPES = new Set(['move', 'hint', 'ask', 'explain-more', 'summary', 'guide', 'assessment']);

function validateCoach(body: any): CoachRequest {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Thiếu nội dung yêu cầu.');
  if (typeof body.sessionId !== 'string' || !body.sessionId || body.sessionId.length > 100) throw new HttpError(400, 'sessionId không hợp lệ.');
  if (body.provider !== 'claude' && body.provider !== 'codex') throw new HttpError(400, 'provider không hợp lệ.');
  if (typeof body.model !== 'string') body.model = '';
  if (!COACH_TYPES.has(body.type)) throw new HttpError(400, 'type không hợp lệ.');
  if ((body.type === 'move' || body.type === 'explain-more') && !body.brief?.move) throw new HttpError(400, 'Thiếu brief.');
  if (body.type === 'hint' && (!body.best || !body.features)) throw new HttpError(400, 'Thiếu best/features.');
  if (body.type === 'ask' && (typeof body.question !== 'string' || !body.features)) throw new HttpError(400, 'Thiếu question/features.');
  if (body.type === 'guide' && (typeof body.question !== 'string' || !body.question.trim() || !body.lesson || typeof body.lesson.title !== 'string')) throw new HttpError(400, 'Thiếu question/lesson.');
  if (body.type === 'assessment' && !body.assessment?.scores) throw new HttpError(400, 'Thiếu assessment.');
  if (body.type === 'summary' && !body.summary) throw new HttpError(400, 'Thiếu summary.');
  return body as CoachRequest;
}

async function coach(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = validateCoach(await readJson(req));
  let message: string;
  try {
    message = buildUserMessage(body);
  } catch {
    throw new HttpError(400, 'Bản dữ kiện không đúng định dạng.');
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const emit = (e: CoachEvent): void => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(e)}\n\n`);
  };

  const abort = new AbortController();
  let finished = false;
  res.on('close', () => {
    if (!finished) abort.abort();
  });

  const hide = wantsConcepts(body);
  let raw = '';
  let shown = 0;
  const onDelta = (text: string): void => {
    raw += text;
    const visible = hide ? visiblePart(raw) : raw;
    if (visible.length > shown) {
      emit({ type: 'delta', text: visible.slice(shown) });
      shown = visible.length;
    }
  };

  try {
    const full = await providers[body.provider].send(body.sessionId, body.model, body.type === 'guide' ? GUIDE_PROMPT : body.type === 'assessment' ? ASSESS_PROMPT : SYSTEM_PROMPT, message, onDelta, abort.signal);
    const parsed = hide ? parseReply(full) : { text: tidy(full), concepts: [] };
    emit({ type: 'done', text: parsed.text, concepts: parsed.concepts });
  } catch (err) {
    if (!abort.signal.aborted) emit({ type: 'error', message: err instanceof Error ? err.message : 'Lỗi không rõ.' });
  } finally {
    finished = true;
    res.end();
  }
}

/** `?limit=` clamped to 1..max; anything unreadable falls back to the default. */
function limitParam(url: URL, fallback: number, max: number): number {
  const n = Number(url.searchParams.get('limit'));
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
}

function validateGame(g: any): SavedGame {
  const ok =
    g && typeof g.id === 'string' && g.id && typeof g.startedAt === 'string' && typeof g.endedAt === 'string' &&
    (g.playerColor === 'w' || g.playerColor === 'b') && Number.isFinite(g.botLevel) && Number.isFinite(g.botElo) &&
    ['win', 'loss', 'draw', 'unfinished'].includes(g.result) && Number.isFinite(g.accuracy) && Number.isFinite(g.estimatedElo) &&
    typeof g.pgn === 'string' && (g.mistakes === undefined || Array.isArray(g.mistakes)) &&
    (g.moves === undefined || Array.isArray(g.moves)) && (g.rated === undefined || typeof g.rated === 'boolean') &&
    (g.mode === undefined || g.mode === 'learn' || g.mode === 'exam') && (g.assessment === undefined || (typeof g.assessment === 'object' && g.assessment !== null && typeof g.assessment.scores === 'object'));
  if (!ok) throw new HttpError(400, 'Ván cờ không đúng định dạng.');
  return g as SavedGame;
}

const server = createServer((req, res) => {
  void (async () => {
    try {
      if (!isLocal(req)) throw new HttpError(403, 'Chỉ dùng được từ máy này.');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      const route = `${req.method} ${path}`;
      if (route === 'GET /api/providers') return json(res, 200, providerStatus());
      if (route === 'POST /api/coach') return await coach(req, res);
      if (route === 'POST /api/coach/reset') {
        const body = await readJson(req);
        if (typeof body.sessionId === 'string') for (const p of Object.values(providers)) p.reset(body.sessionId);
        return json(res, 200, { ok: true });
      }
      if (route === 'POST /api/games') {
        saveGame(validateGame(await readJson(req)));
        return json(res, 200, { ok: true });
      }
      if (route === 'GET /api/games') return json(res, 200, listGames(limitParam(url, 30, 200)));
      if (req.method === 'GET' && path.startsWith('/api/games/')) {
        const game = getGame(decodeURIComponent(path.slice('/api/games/'.length)));
        if (!game) throw new HttpError(404, 'Không tìm thấy ván cờ.');
        return json(res, 200, game);
      }
      if (route === 'GET /api/assessments') return json(res, 200, getAssessments(limitParam(url, 10, 100)));
      if (route === 'GET /api/drills') return json(res, 200, getDrills(limitParam(url, 10, 100)));
      const drill = /^\/api\/drills\/(\d+)\/result$/.exec(path);
      if (req.method === 'POST' && drill) {
        const body = await readJson(req);
        if (!body || typeof body.correct !== 'boolean') throw new HttpError(400, 'Thiếu trường "correct" (true/false).');
        const result = recordDrillResult(Number(drill[1]), body.correct);
        if (!result) throw new HttpError(404, 'Không tìm thấy bài luyện.');
        return json(res, 200, result);
      }
      if (route === 'GET /api/profile') return json(res, 200, getProfile());
      throw new HttpError(404, 'Không tìm thấy.');
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(err);
      if (res.headersSent) return void res.end();
      json(res, status, { error: err instanceof Error ? err.message : 'Lỗi máy chủ.' });
    }
  })();
});

function shutdown(): void {
  for (const p of Object.values(providers)) p.shutdown();
  closeDb();
}
process.on('exit', shutdown);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sig, () => process.exit(0));

server.listen(PORT, HOST, () => {
  console.log(`[server] http://${HOST}:${PORT}`);
  // Start the CLI now so the first move of the first game does not wait for it.
  if (onPath('claude')) (providers.claude as ClaudeProvider).warm('sonnet', SYSTEM_PROMPT);
  if (onPath('codex')) (providers.codex as CodexProvider).warm();
});

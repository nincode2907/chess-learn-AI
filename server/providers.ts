// Coach providers: the CLIs already logged in on this machine, driven as plain text generators.
// No tools, no MCP, no shell strings: children are spawned with argument arrays in an empty dir.
import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ProviderId } from '../src/core/types.ts';

export interface CoachProvider {
  /** Resolves with the full reply. Rejects with an Error whose message is safe to show (Vietnamese). */
  send(
    sessionId: string,
    model: string,
    systemPrompt: string,
    userMessage: string,
    onDelta: (text: string) => void,
    signal: AbortSignal,
  ): Promise<string>;
  reset(sessionId: string): void;
  shutdown(): void;
}

const MESSAGE_TIMEOUT_MS = 90_000;
const SESSION_IDLE_MS = 30 * 60_000;
const MAX_SESSIONS = 4;
/** After this many turns the conversation is restarted so its context stays small and fast. */
const MAX_TURNS = 60;

/** An empty working directory, so no CLAUDE.md / AGENTS.md / project settings are picked up. */
const WORK_DIR = join(tmpdir(), 'chess-learn-ai-coach');
mkdirSync(WORK_DIR, { recursive: true });

export function onPath(cmd: string): boolean {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' });
  return r.status === 0;
}

export class AbortedError extends Error {
  constructor() {
    super('Đã huỷ.');
    this.name = 'AbortError';
  }
}

// ---------------------------------------------------------------------------------------------
// Claude Code CLI: one long-lived `claude -p --input-format stream-json` process per session.
// ---------------------------------------------------------------------------------------------

const CLAUDE_MODELS = new Set(['sonnet', 'haiku', 'opus', 'fable']);

export function claudeArgs(model: string, systemPrompt: string): string[] {
  return [
    '-p',
    '--input-format', 'stream-json',
    '--output-format', 'stream-json',
    '--verbose',
    '--include-partial-messages',
    // No agent abilities at all: it only writes text.
    '--tools', '',
    '--strict-mcp-config',
    '--mcp-config', '{"mcpServers":{}}',
    '--disable-slash-commands',
    // Skips CLAUDE.md, hooks, plugins, skills; subscription login keeps working (unlike --bare).
    '--safe-mode',
    '--no-session-persistence',
    '--effort', 'low',
    '--system-prompt', systemPrompt,
    '--model', model,
  ];
}

interface Pending {
  text: string;
  onDelta: (text: string) => void;
  resolve: (text: string) => void;
  reject: (err: Error) => void;
}

class ClaudeProc {
  child: ChildProcessWithoutNullStreams;
  key: string;
  alive = true;
  turns = 0;
  lastUsed = Date.now();
  pending: Pending | null = null;
  private buf = '';
  private stderr = '';

  constructor(model: string, systemPrompt: string) {
    this.key = model + '\u0000' + systemPrompt;
    this.child = spawn('claude', claudeArgs(model, systemPrompt), { cwd: WORK_DIR, stdio: ['pipe', 'pipe', 'pipe'] });
    this.child.stdout.setEncoding('utf8');
    this.child.stderr.setEncoding('utf8');
    this.child.stdout.on('data', (d: string) => this.onData(d));
    this.child.stderr.on('data', (d: string) => {
      this.stderr = (this.stderr + d).slice(-2000);
    });
    this.child.stdin.on('error', () => {});
    this.child.on('error', (err) => this.die(new Error(`Không chạy được Claude Code CLI: ${err.message}`)));
    this.child.on('exit', (code) => {
      const detail = this.stderr.trim().split('\n').pop() ?? '';
      this.die(new Error(`Claude Code CLI đã dừng (mã ${code}). ${detail}`.trim()));
    });
  }

  private die(err: Error): void {
    this.alive = false;
    const p = this.pending;
    this.pending = null;
    p?.reject(err);
  }

  private onData(chunk: string): void {
    this.buf += chunk;
    let i: number;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, i);
      this.buf = this.buf.slice(i + 1);
      if (!line.trim()) continue;
      let e: any;
      try {
        e = JSON.parse(line);
      } catch {
        continue;
      }
      this.onEvent(e);
    }
  }

  private onEvent(e: any): void {
    const p = this.pending;
    if (!p) return;
    if (e.type === 'stream_event') {
      const ev = e.event;
      if (ev?.type === 'content_block_delta' && ev.delta?.type === 'text_delta' && typeof ev.delta.text === 'string') {
        p.text += ev.delta.text;
        p.onDelta(ev.delta.text);
      }
    } else if (e.type === 'result') {
      this.pending = null;
      this.turns++;
      this.lastUsed = Date.now();
      if (e.is_error) {
        p.reject(new Error(`Claude báo lỗi: ${String(e.result ?? e.subtype ?? 'không rõ').slice(0, 300)}`));
      } else {
        p.resolve(p.text || (typeof e.result === 'string' ? e.result : ''));
      }
    }
  }

  ask(message: string, onDelta: (text: string) => void): Promise<string> {
    return new Promise((resolve, reject) => {
      this.pending = { text: '', onDelta, resolve, reject };
      this.lastUsed = Date.now();
      this.child.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: message } }) + '\n');
    });
  }

  kill(): void {
    this.alive = false;
    this.pending = null;
    this.child.removeAllListeners('exit');
    this.child.on('error', () => {});
    try {
      this.child.kill('SIGKILL');
    } catch {
      /* already gone */
    }
  }
}

export class ClaudeProvider implements CoachProvider {
  private sessions = new Map<string, ClaudeProc>();
  private spare: ClaudeProc | null = null;
  private sweeper: NodeJS.Timeout;

  constructor() {
    this.sweeper = setInterval(() => this.sweep(), 60_000);
    this.sweeper.unref();
  }

  /** Starts a process now so the first move of the next game does not pay the CLI's startup. */
  warm(model: string, systemPrompt: string): void {
    const m = CLAUDE_MODELS.has(model) ? model : 'sonnet';
    const key = m + '\u0000' + systemPrompt;
    if (this.spare?.alive && this.spare.key === key) return;
    this.spare?.kill();
    this.spare = new ClaudeProc(m, systemPrompt);
  }

  private acquire(sessionId: string, model: string, systemPrompt: string): ClaudeProc {
    const key = model + '\u0000' + systemPrompt;
    const cur = this.sessions.get(sessionId);
    if (cur && cur.alive && !cur.pending && cur.key === key && cur.turns < MAX_TURNS) return cur;
    // Dead, still answering an abandoned request, another model, or grown too long: start over.
    cur?.kill();
    let proc: ClaudeProc;
    if (this.spare?.alive && this.spare.key === key) {
      proc = this.spare;
      this.spare = null;
    } else {
      proc = new ClaudeProc(model, systemPrompt);
    }
    this.sessions.set(sessionId, proc);
    this.warm(model, systemPrompt);
    this.evict(sessionId);
    return proc;
  }

  private evict(keep: string): void {
    while (this.sessions.size > MAX_SESSIONS) {
      let oldest: string | null = null;
      for (const [id, p] of this.sessions) {
        if (id === keep || p.pending) continue;
        if (oldest === null || p.lastUsed < this.sessions.get(oldest)!.lastUsed) oldest = id;
      }
      if (oldest === null) return;
      this.reset(oldest);
    }
  }

  private sweep(): void {
    const now = Date.now();
    for (const [id, p] of this.sessions) {
      if (!p.alive || (!p.pending && now - p.lastUsed > SESSION_IDLE_MS)) this.reset(id);
    }
  }

  async send(
    sessionId: string,
    model: string,
    systemPrompt: string,
    userMessage: string,
    onDelta: (text: string) => void,
    signal: AbortSignal,
  ): Promise<string> {
    if (signal.aborted) throw new AbortedError();
    const m = CLAUDE_MODELS.has(model) ? model : 'sonnet';
    const proc = this.acquire(sessionId, m, systemPrompt);
    const drop = (): void => {
      proc.kill();
      if (this.sessions.get(sessionId) === proc) this.sessions.delete(sessionId);
    };
    return new Promise<string>((resolve, reject) => {
      let settled = false;
      const finish = (fn: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        fn();
      };
      const onAbort = (): void => {
        drop();
        finish(() => reject(new AbortedError()));
      };
      const timer = setTimeout(() => {
        drop();
        finish(() => reject(new Error('Claude trả lời quá lâu (hơn 90 giây). Hãy thử lại.')));
      }, MESSAGE_TIMEOUT_MS);
      signal.addEventListener('abort', onAbort, { once: true });
      proc.ask(userMessage, onDelta).then(
        (text) => finish(() => resolve(text)),
        (err: Error) => {
          if (this.sessions.get(sessionId) === proc) this.sessions.delete(sessionId);
          finish(() => reject(err));
        },
      );
    });
  }

  reset(sessionId: string): void {
    this.sessions.get(sessionId)?.kill();
    this.sessions.delete(sessionId);
  }

  shutdown(): void {
    clearInterval(this.sweeper);
    for (const p of this.sessions.values()) p.kill();
    this.sessions.clear();
    this.spare?.kill();
    this.spare = null;
  }
}

// ---------------------------------------------------------------------------------------------
// Codex CLI: one `codex exec` per message (no streaming, no memory between messages).
// ---------------------------------------------------------------------------------------------

export function codexArgs(model: string): string[] {
  const args = [
    'exec',
    '--json',
    '--skip-git-repo-check',
    '--sandbox', 'read-only',
    '--ephemeral',
    '--color', 'never',
    '-C', WORK_DIR,
  ];
  if (model) args.push('-m', model);
  args.push('-'); // prompt on stdin
  return args;
}

export class CodexProvider implements CoachProvider {
  private running = new Set<ChildProcessWithoutNullStreams>();

  send(
    _sessionId: string,
    model: string,
    systemPrompt: string,
    userMessage: string,
    onDelta: (text: string) => void,
    signal: AbortSignal,
  ): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      if (signal.aborted) return reject(new AbortedError());
      const safeModel = /^[\w.:-]{1,60}$/.test(model) ? model : '';
      const child = spawn('codex', codexArgs(safeModel), { cwd: WORK_DIR, stdio: ['pipe', 'pipe', 'pipe'] });
      this.running.add(child);
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      let buf = '';
      let stderr = '';
      let message = '';
      let failure = '';
      let settled = false;
      const finish = (fn: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        this.running.delete(child);
        fn();
      };
      const onAbort = (): void => {
        child.kill('SIGKILL');
        finish(() => reject(new AbortedError()));
      };
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        finish(() => reject(new Error('Codex trả lời quá lâu (hơn 90 giây). Hãy thử lại.')));
      }, MESSAGE_TIMEOUT_MS);
      signal.addEventListener('abort', onAbort, { once: true });

      const onEvent = (e: any): void => {
        if (e.type === 'item.completed' && e.item?.type === 'agent_message' && typeof e.item.text === 'string') {
          message = e.item.text; // the last agent message is the answer
        } else if (e.type === 'error' || e.type === 'turn.failed') {
          failure = String(e.message ?? e.error?.message ?? 'không rõ').slice(0, 300);
        }
      };
      child.stdout.on('data', (d: string) => {
        buf += d;
        let i: number;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 1);
          if (!line.trim()) continue;
          try {
            onEvent(JSON.parse(line));
          } catch {
            /* not JSON: ignore */
          }
        }
      });
      child.stderr.on('data', (d: string) => {
        stderr = (stderr + d).slice(-2000);
      });
      child.stdin.on('error', () => {});
      child.on('error', (err) => finish(() => reject(new Error(`Không chạy được Codex CLI: ${err.message}`))));
      child.on('exit', (code) => {
        if (message) {
          onDelta(message);
          return finish(() => resolve(message));
        }
        const detail = failure || stderr.trim().split('\n').pop() || '';
        finish(() =>
          reject(
            new Error(
              `Codex không trả lời được (mã ${code}). Hãy chạy "codex login" trong terminal rồi thử lại, hoặc chuyển sang Claude trong phần cài đặt. ${detail}`.trim(),
            ),
          ),
        );
      });
      child.stdin.end(`${systemPrompt}\n\n=====\n\n${userMessage}\n`);
    });
  }

  reset(): void {}

  shutdown(): void {
    for (const c of this.running) c.kill('SIGKILL');
    this.running.clear();
  }
}

export function createProviders(): Record<ProviderId, CoachProvider> {
  return { claude: new ClaudeProvider(), codex: new CodexProvider() };
}

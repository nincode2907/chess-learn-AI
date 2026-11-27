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
// Codex CLI fallback: one `codex exec` per message (no streaming, no memory between messages).
// Used only when the app-server below cannot be started.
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

export class CodexExecProvider implements CoachProvider {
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

// ---------------------------------------------------------------------------------------------
// Codex app-server: one long-lived `codex app-server` speaking JSON-RPC over stdio, one thread
// per coach session (so the coach remembers the game), streamed agent-message deltas.
// ---------------------------------------------------------------------------------------------

export const CODEX_MODELS = ['gpt-6-luna', 'gpt-6.1-terra', 'gpt-6.2-sol'];
const CODEX_DEFAULT_MODEL = CODEX_MODELS[0];
/** Per-move coaching wants speed; every listed model supports "low". */
const CODEX_EFFORT = 'low';
const RPC_TIMEOUT_MS = 20_000;

/** Text only: no shell, no apps, no plugins, no web, no project docs, no extra prompt blocks. */
const CODEX_POLICY: Record<string, string | number | boolean> = {
  project_doc_max_bytes: 0,
  web_search: 'disabled',
  sandbox_mode: 'read-only',
  approval_policy: 'never',
  'sandbox_workspace_write.network_access': false,
  'apps._default.enabled': false,
  'features.shell_tool': false,
  'features.unified_exec': false,
  'features.apps': false,
  'features.plugins': false,
  'features.multi_agent': false,
  'features.computer_use': false,
  'features.shell_snapshot': false,
  'features.memories': false,
  'features.hooks': false,
  'features.remote_control': false,
  'features.multi_agent_v2.enabled': false,
  'features.sleep_tool': false,
  'features.goals': false,
  'features.image_generation': false,
  'skills.include_instructions': false,
  include_permissions_instructions: false,
  include_apps_instructions: false,
  include_collaboration_mode_instructions: false,
  include_environment_context: false,
  'analytics.enabled': false,
  // The user's config runs a desktop notifier after every turn; the coach must not trigger it.
  notify: '[]',
};

export function codexAppServerArgs(): string[] {
  const args = ['app-server', '--listen', 'stdio://'];
  for (const [k, v] of Object.entries(CODEX_POLICY)) {
    args.push('-c', `${k}=${k === 'notify' ? v : JSON.stringify(v)}`);
  }
  return args;
}

type RpcListener = (method: string, params: any) => void;

class CodexAppServer {
  child: ChildProcessWithoutNullStreams;
  alive = true;
  readonly ready: Promise<void>;
  listeners = new Set<RpcListener>();
  /** Called once when the process is gone, so turns in flight can fail. */
  deaths = new Set<(err: Error) => void>();
  private seq = 0;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void; timer: NodeJS.Timeout }>();
  private buf = '';

  constructor() {
    this.child = spawn('codex', codexAppServerArgs(), { cwd: WORK_DIR, stdio: ['pipe', 'pipe', 'pipe'] });
    this.child.stdout.setEncoding('utf8');
    this.child.stderr.resume();
    this.child.stdin.on('error', () => {});
    this.child.stdout.on('data', (d: string) => this.onData(d));
    this.child.on('error', (err) => this.die(new Error(`Không chạy được Codex app-server: ${err.message}`)));
    this.child.on('exit', (code) => this.die(new Error(`Codex app-server đã dừng (mã ${code}).`)));
    this.ready = this.request('initialize', {
      clientInfo: { name: 'chess_learn_ai', title: 'Chess Learn AI', version: '0.1.0' },
      capabilities: { experimentalApi: true },
    }).then(() => this.write({ method: 'initialized' }));
    this.ready.catch(() => {});
  }

  private write(msg: object): void {
    if (this.alive) this.child.stdin.write(JSON.stringify(msg) + '\n');
  }

  private die(err: Error): void {
    if (!this.alive) return;
    this.alive = false;
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(err);
    }
    this.pending.clear();
    for (const d of [...this.deaths]) d(err);
    this.deaths.clear();
  }

  private onData(chunk: string): void {
    this.buf += chunk;
    let i: number;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, i);
      this.buf = this.buf.slice(i + 1);
      if (!line.trim()) continue;
      let m: any;
      try {
        m = JSON.parse(line);
      } catch {
        continue;
      }
      if (typeof m.method === 'string') {
        if (m.id !== undefined) {
          // A server-to-client request (an approval prompt, a tool call): the coach never grants any.
          this.write({ id: m.id, error: { code: -32601, message: 'not supported by this client' } });
        } else {
          for (const l of [...this.listeners]) l(m.method, m.params ?? {});
        }
      } else if (m.id !== undefined && this.pending.has(m.id)) {
        const p = this.pending.get(m.id)!;
        this.pending.delete(m.id);
        clearTimeout(p.timer);
        if (m.error) p.reject(new Error(String(m.error.message ?? 'lỗi không rõ').slice(0, 300)));
        else p.resolve(m.result ?? {});
      }
    }
  }

  request(method: string, params: object): Promise<any> {
    if (!this.alive) return Promise.reject(new Error('Codex app-server không chạy.'));
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Codex app-server không phản hồi (${method}).`));
      }, RPC_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer });
      this.write({ id, method, params });
    });
  }

  kill(): void {
    this.die(new Error('Codex app-server đã tắt.'));
    this.child.removeAllListeners('exit');
    try {
      this.child.kill('SIGKILL');
    } catch {
      /* already gone */
    }
  }
}

interface CodexThread {
  id: string;
  key: string;
  server: CodexAppServer;
  turns: number;
  lastUsed: number;
  busy: boolean;
}

export class CodexProvider implements CoachProvider {
  private server: CodexAppServer | null = null;
  private threads = new Map<string, CodexThread>();
  private fallback = new CodexExecProvider();
  /** Set when the app-server could not be started; cleared after a while to retry. */
  private brokenUntil = 0;
  /** True once any message had to go through `codex exec`. */
  usedFallback = false;
  private sweeper: NodeJS.Timeout;

  constructor() {
    this.sweeper = setInterval(() => this.sweep(), 60_000);
    this.sweeper.unref();
  }

  /** Starts the app-server now (about half a second) so the first message does not wait for it. */
  warm(): void {
    void this.connect().catch(() => {});
  }

  private async connect(): Promise<CodexAppServer> {
    if (!this.server?.alive) {
      this.threads.clear();
      this.server = new CodexAppServer();
    }
    const s = this.server;
    await s.ready;
    return s;
  }

  private sweep(): void {
    const now = Date.now();
    for (const [id, t] of this.threads) {
      if (!t.server.alive || (!t.busy && now - t.lastUsed > SESSION_IDLE_MS)) this.threads.delete(id);
    }
  }

  private async thread(server: CodexAppServer, sessionId: string, model: string, systemPrompt: string): Promise<CodexThread> {
    const key = model + '\u0000' + systemPrompt;
    const cur = this.threads.get(sessionId);
    if (cur && cur.server === server && !cur.busy && cur.key === key && cur.turns < MAX_TURNS) return cur;
    this.threads.delete(sessionId);
    const res = await server.request('thread/start', {
      model,
      cwd: WORK_DIR,
      approvalPolicy: 'never',
      sandbox: 'read-only',
      baseInstructions: systemPrompt,
      developerInstructions: '',
      ephemeral: true,
      config: { model_reasoning_effort: CODEX_EFFORT },
    });
    const id = res?.thread?.id;
    if (typeof id !== 'string' || !id) throw new Error('Codex không trả về mã hội thoại.');
    const t: CodexThread = { id, key, server, turns: 0, lastUsed: Date.now(), busy: false };
    this.threads.set(sessionId, t);
    while (this.threads.size > MAX_SESSIONS) {
      const oldest = [...this.threads.entries()].filter(([k, v]) => k !== sessionId && !v.busy).sort((a, b) => a[1].lastUsed - b[1].lastUsed)[0];
      if (!oldest) break;
      this.threads.delete(oldest[0]);
    }
    return t;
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
    const m = CODEX_MODELS.includes(model) ? model : CODEX_DEFAULT_MODEL;
    let server: CodexAppServer;
    try {
      if (Date.now() < this.brokenUntil) throw new Error('app-server tạm ngưng');
      server = await this.connect();
    } catch {
      // The app-server cannot start on this machine/version: answer through `codex exec` instead.
      if (!this.brokenUntil || Date.now() >= this.brokenUntil) this.brokenUntil = Date.now() + 5 * 60_000;
      this.server?.kill();
      this.server = null;
      this.usedFallback = true;
      return this.fallback.send(sessionId, m, systemPrompt, userMessage, onDelta, signal);
    }
    if (signal.aborted) throw new AbortedError();
    const t = await this.thread(server, sessionId, m, systemPrompt);
    if (signal.aborted) throw new AbortedError();
    t.busy = true;
    t.lastUsed = Date.now();

    return new Promise<string>((resolve, reject) => {
      let text = '';
      let lastItemText = '';
      let turnId = '';
      let failure = '';
      let settled = false;
      const forget = (): void => {
        if (this.threads.get(sessionId) === t) this.threads.delete(sessionId);
      };
      const finish = (fn: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        server.listeners.delete(listener);
        server.deaths.delete(onDeath);
        t.busy = false;
        t.lastUsed = Date.now();
        fn();
      };
      const interrupt = (): void => {
        // The thread is dropped either way: a half-finished turn must not leak into the next reply.
        forget();
        if (turnId) server.request('turn/interrupt', { threadId: t.id, turnId }).catch(() => {});
      };
      const onAbort = (): void => {
        interrupt();
        finish(() => reject(new AbortedError()));
      };
      const onDeath = (err: Error): void => {
        forget();
        finish(() => reject(err));
      };
      const timer = setTimeout(() => {
        interrupt();
        finish(() => reject(new Error('Codex trả lời quá lâu (hơn 90 giây). Hãy thử lại.')));
      }, MESSAGE_TIMEOUT_MS);
      const listener: RpcListener = (method, p) => {
        if (p.threadId !== t.id) return;
        if (method === 'turn/started') {
          turnId = p.turn?.id ?? turnId;
          if (signal.aborted) interrupt();
        } else if (method === 'item/agentMessage/delta') {
          if (typeof p.delta === 'string' && p.delta && !signal.aborted) {
            text += p.delta;
            onDelta(p.delta);
          }
        } else if (method === 'item/completed') {
          if (p.item?.type === 'agentMessage' && typeof p.item.text === 'string') lastItemText = p.item.text;
        } else if (method === 'error') {
          if (p.willRetry !== true) failure = String(p.error?.message ?? p.message ?? 'không rõ').slice(0, 300);
        } else if (method === 'turn/completed') {
          const status = p.turn?.status;
          if (status === 'completed' && (text || lastItemText)) {
            t.turns++;
            if (!text) onDelta(lastItemText);
            finish(() => resolve(text || lastItemText));
          } else {
            forget();
            const detail = failure || String(p.turn?.error?.message ?? '').slice(0, 300);
            finish(() =>
              reject(
                new Error(
                  `Codex không trả lời được. Hãy chạy "codex login" trong terminal rồi thử lại, hoặc chuyển sang Claude trong phần cài đặt. ${detail}`.trim(),
                ),
              ),
            );
          }
        }
      };
      server.listeners.add(listener);
      server.deaths.add(onDeath);
      signal.addEventListener('abort', onAbort, { once: true });
      server
        .request('turn/start', {
          threadId: t.id,
          input: [{ type: 'text', text: userMessage, text_elements: [] }],
          model: m,
          effort: CODEX_EFFORT,
          approvalPolicy: 'never',
          sandboxPolicy: { type: 'readOnly', networkAccess: false },
        })
        .then(
          (res) => {
            turnId = res?.turn?.id ?? turnId;
            if (signal.aborted) interrupt();
          },
          (err: Error) => {
            forget();
            finish(() => reject(new Error(`Codex từ chối yêu cầu: ${err.message}`)));
          },
        );
    });
  }

  reset(sessionId: string): void {
    this.threads.delete(sessionId);
  }

  shutdown(): void {
    clearInterval(this.sweeper);
    this.threads.clear();
    this.server?.kill();
    this.server = null;
    this.fallback.shutdown();
  }
}

export function createProviders(): Record<ProviderId, CoachProvider> {
  return { claude: new ClaudeProvider(), codex: new CodexProvider() };
}

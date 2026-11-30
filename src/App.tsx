import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from './components/Board.tsx';
import { BoardHoverContext, CoachPanel, stripConcepts, type BoardHover, type FeedItem, type MoveRecord, type StreamState, type SummaryStats, OpenGuideContext } from './components/CoachPanel.tsx';
import { Guide } from './components/Guide.tsx';
import { Review } from './components/Review.tsx';
import { Drills } from './components/Drills.tsx';
import { Setup, loadSettings, saveSettings, type Settings } from './components/Setup.tsx';
import { sharedEngine, type Engine } from './core/engine.ts';
import { chooseBotMove, levelByNumber } from './core/bot.ts';
import { quickNote, wantsAutoCoach } from './core/quick.ts';
import { sharedMaia } from './core/maia.ts';
import { buildMoveBrief, toBriefLine } from './core/brief.ts';
import { analyzePosition, describeLineFacts } from './core/features.ts';
import { GRADE_INFO, emptyCounts, estimateElo, gameAccuracy } from './core/grade.ts';
import { playSound } from './sound.ts';
import { SoundToggle } from './components/SoundToggle.tsx';
import { getAssessments, resetCoach, saveGame, streamCoach } from './api.ts';
import { assess, compare } from './core/assessment.ts';
import type { Assessment, CoachRequest, Color, Grade, PositionEval, SavedGame } from './core/types.ts';

type Phase = 'setup' | 'player' | 'grading' | 'await-continue' | 'bot-thinking' | 'over';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type CoachBody = DistributiveOmit<CoachRequest, 'sessionId' | 'provider' | 'model'>;

interface GameState {
  phase: Phase;
  fen: string;
  records: MoveRecord[];
  feed: FeedItem[];
  /** Engine evaluation of the current position while it is the player's turn. */
  currentEval: PositionEval | null;
  hintLevel: number;
  /** A past position shown on the board, or null for the live one. */
  viewPly: number | null;
  resultText: string | null;
}

const START: GameState = {
  phase: 'setup',
  fen: new Chess().fen(),
  records: [],
  feed: [],
  currentEval: null,
  hintLevel: 0,
  viewPly: null,
  resultText: null,
};

const MIN_MOVES_FOR_ELO = 10;
const BAD: Grade[] = ['inaccuracy', 'mistake', 'blunder'];

function gameOverReason(c: Chess): string | null {
  if (c.isCheckmate()) return 'Chiếu hết';
  if (c.isStalemate()) return 'Hoà do hết nước đi (pat)';
  if (c.isThreefoldRepetition()) return 'Hoà do lặp lại thế cờ ba lần';
  if (c.isInsufficientMaterial()) return 'Hoà do không đủ quân chiếu hết';
  if (c.isDraw()) return 'Hoà theo luật 50 nước';
  return null;
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [game, setGame] = useState<GameState>(START);
  const gameRef = useRef(game);
  const update = useCallback((fn: (s: GameState) => GameState) => {
    gameRef.current = fn(gameRef.current);
    setGame(gameRef.current);
  }, []);

  const chess = useRef(new Chess());
  const analysis = useRef<Engine | null>(null);
  const botEngine = useRef<Engine | null>(null);
  /** Bumped whenever the position history changes outside the normal flow (new game, take back). */
  const token = useRef(0);
  const playerColor = useRef<Color>('w');
  const sessionId = useRef('');
  const startedAt = useRef('');
  /** Evaluation of the position the player is about to move from. */
  const playerEval = useRef<{ fen: string; promise: Promise<PositionEval> } | null>(null);
  /** Evaluation of the position the bot is about to move from. */
  const botEval = useRef<PositionEval | null>(null);
  const coachCtl = useRef<AbortController | null>(null);
  const coachIdle = useRef<Promise<void>>(Promise.resolve());
  const feedId = useRef(1);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [question, setQuestion] = useState('');
  /** A move or square the pointer rests on in the coach's text. */
  const [hover, setHover] = useState<BoardHover | null>(null);
  /** Which screen is showing besides the game itself. */
  const [view, setView] = useState<{ name: 'play' } | { name: 'review'; id: string } | { name: 'drills' } | { name: 'guide'; lesson: string | null }>({ name: 'play' });
  const viewRef = useRef(view.name);
  viewRef.current = view.name;
  const openGuide = useCallback((lesson: string | null = null) => setView({ name: 'guide', lesson }), []);
  /** Id of the finished game once it is stored and can be reviewed. */
  const [savedGameId, setSavedGameId] = useState<string | null>(null);

  // The engines live for the whole page: a search in flight must survive re-renders and hot reloads.
  if (!analysis.current) analysis.current = sharedEngine('analysis');
  if (!botEngine.current) botEngine.current = sharedEngine('bot');
  sharedMaia(); // starts loading the human-like bot model

  // ---- helpers -------------------------------------------------------------------------------

  const patchRecord = useCallback(
    (ply: number, patch: Partial<MoveRecord> | ((r: MoveRecord) => Partial<MoveRecord>)) => {
      update((s) => ({
        ...s,
        records: s.records.map((r) => (r.ply === ply ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)),
      }));
    },
    [update],
  );

  const patchFeed = useCallback(
    (id: number, patch: { text?: string; state?: StreamState }) => {
      update((s) => ({ ...s, feed: s.feed.map((f) => (f.id === id && f.kind !== 'move' ? { ...f, ...patch } : f)) }));
    },
    [update],
  );

  /** Streams one coach reply. Any reply still streaming is cut off first. */
  const runCoach = useCallback(
    (body: CoachBody, onText: (text: string) => void, onEnd: (r: { text: string; concepts: string[]; error: string | null }) => void): Promise<void> => {
      coachCtl.current?.abort();
      const ctl = new AbortController();
      coachCtl.current = ctl;
      let acc = '';
      let ended = false;
      const finish = (r: { text: string; concepts: string[]; error: string | null }) => {
        if (ended) return;
        ended = true;
        onEnd(r);
      };
      const req = {
        ...body,
        sessionId: sessionId.current,
        provider: settingsRef.current.provider,
        model: settingsRef.current.model,
      } as CoachRequest;
      const p = streamCoach(
        req,
        (e) => {
          if (ctl.signal.aborted) return;
          if (e.type === 'delta') {
            acc += e.text;
            onText(acc);
          } else if (e.type === 'done') {
            finish({ text: e.text || acc, concepts: e.concepts, error: null });
          } else {
            finish({ text: acc, concepts: [], error: e.message });
          }
        },
        ctl.signal,
      )
        .catch(() => undefined)
        .then(() => finish({ text: stripConcepts(acc), concepts: [], error: null }));
      coachIdle.current = p;
      return p;
    },
    [],
  );

  const setPlayerEval = useCallback(
    (fen: string, promise: Promise<PositionEval>) => {
      playerEval.current = { fen, promise };
      const t = token.current;
      void promise.then((ev) => {
        if (t === token.current && playerEval.current?.fen === fen) update((s) => ({ ...s, currentEval: ev }));
      });
    },
    [update],
  );

  /** `auto`: called right after a move, so "Sơ lược" mode decides whether the AI speaks at all. */
  const coachMove = useCallback(
    (ply: number, auto = false) => {
      const rec = gameRef.current.records[ply];
      if (!rec?.brief) return;
      if (auto && settingsRef.current.detail === 'off') return;
      const short = auto && settingsRef.current.detail === 'brief';
      if (short && !wantsAutoCoach(rec.brief)) return;
      patchRecord(ply, { coachState: 'streaming', coachText: '', coachError: null });
      void runCoach(
        { type: 'move', brief: rec.brief, short },
        (text) => patchRecord(ply, { coachText: text }),
        (r) => patchRecord(ply, { coachText: r.text, coachState: r.error ? 'error' : 'done', coachError: r.error, concepts: r.concepts }),
      );
    },
    [patchRecord, runCoach],
  );

  // ---- end of game ---------------------------------------------------------------------------

  const finishGame = useCallback(
    async (resigned: boolean) => {
      const t = token.current;
      const c = chess.current;
      const s = gameRef.current;
      const mine = s.records.filter((r) => r.isPlayer && r.brief);
      const counts = emptyCounts();
      for (const r of mine) counts[r.brief!.grade.grade]++;
      const accuracy = gameAccuracy(mine.map((r) => r.brief!.grade.accuracy));
      let result: SavedGame['result'] = 'draw';
      let resultText = gameOverReason(c) ?? 'Ván cờ kết thúc';
      if (resigned) {
        result = 'loss';
        resultText = 'Bạn xin thua';
      } else if (c.isCheckmate()) {
        const won = c.turn() !== playerColor.current;
        result = won ? 'win' : 'loss';
        resultText = won ? 'Bạn thắng — chiếu hết!' : 'Bạn thua — bị chiếu hết';
      }
      const level = levelByNumber(settingsRef.current.level);
      // Too few moves say nothing about strength, and beating a weak bot cannot prove a high rating.
      const enoughMoves = mine.length >= MIN_MOVES_FOR_ELO;
      const estimatedElo = enoughMoves
        ? Math.min(estimateElo({ accuracy, botElo: level.elo, result, moves: mine.length }), level.elo + 600)
        : null;
      // Exam games get a personal assessment, compared with the earlier exam games.
      let assessment: Assessment | undefined;
      let stats: SummaryStats = { resultText, accuracy, estimatedElo, counts };
      if (settingsRef.current.mode === 'exam' && enoughMoves) {
        assessment = assess({
          accuracy,
          result,
          moves: s.records.map((r) => ({
            ply: r.ply,
            san: r.san,
            uci: r.uci,
            isPlayer: r.isPlayer,
            playerWin: r.brief?.playerWin ?? null,
            grade: r.brief?.grade.grade ?? null,
            winDrop: r.brief?.grade.winDrop ?? null,
            bestSan: null,
            bestUci: null,
            coachText: '',
            concepts: [],
          })),
        });
        const history = await getAssessments(5).catch(() => []);
        if (t !== token.current) return;
        stats = {
          ...stats,
          assessment: {
            current: assessment,
            comparison: compare(assessment, level.elo, history),
            botElo: level.elo,
            result,
            provider: settingsRef.current.provider,
            model: settingsRef.current.model,
            sessionId: sessionId.current,
          },
        };
      }
      const id = feedId.current++;
      update((st) => ({
        ...st,
        phase: 'over',
        resultText,
        viewPly: null,
        feed: [...st.feed, { id, kind: 'summary', text: '', state: mine.length ? 'streaming' : 'done', stats }],
      }));
      playSound('gameEnd');
      if (mine.length === 0) return;
      const eloForRecord = estimatedElo ?? 0;

      const worst = mine
        .filter((r) => BAD.includes(r.brief!.grade.grade))
        .sort((a, b) => b.brief!.grade.winDrop - a.brief!.grade.winDrop);
      const endedAt = new Date().toISOString();
      const pgn = c.pgn();
      // Every game is kept for review and drills; only long enough ones count towards the Elo estimate.
      const persist = () => {
        const records = gameRef.current.records;
        const bad = records.filter((r) => r.isPlayer && r.brief && BAD.includes(r.brief.grade.grade));
        return saveGame({
          id: sessionId.current,
          startedAt: startedAt.current,
          endedAt,
          playerColor: playerColor.current,
          botLevel: level.level,
          botElo: level.elo,
          result,
          accuracy,
          estimatedElo: eloForRecord,
          rated: enoughMoves,
          mode: settingsRef.current.mode,
          assessment,
          counts,
          pgn,
          mistakes: bad.map((r) => ({
            ply: r.ply,
            san: r.san,
            fen: r.fenBefore,
            grade: r.brief!.grade.grade,
            winDrop: r.brief!.grade.winDrop,
            concepts: r.concepts.length ? r.concepts : r.brief!.conceptHints,
            bestSan: r.brief!.best?.san ?? null,
            bestUci: r.brief!.best ? r.bestUci : null,
          })),
          moves: records.map((r) => ({
            ply: r.ply,
            san: r.san,
            uci: r.uci,
            isPlayer: r.isPlayer,
            playerWin: r.brief?.playerWin ?? null,
            grade: r.brief?.grade.grade ?? null,
            winDrop: r.brief?.grade.winDrop ?? null,
            bestSan: r.brief?.best?.san ?? null,
            bestUci: r.brief?.best ? r.bestUci : null,
            // In "Sơ lược" mode the logic-built note is what the player read, so it is saved too.
            coachText: [r.brief && (settingsRef.current.detail === 'brief' || !r.coachText) ? quickNote(r.brief) : '', stripConcepts(r.coachText)].filter(Boolean).join('\n\n'),
            concepts: r.concepts,
          })),
        }).then(
          () => setSavedGameId(sessionId.current),
          () => undefined,
        );
      };
      void persist();

      // Let the last move's explanation finish before the summary takes over the coach.
      await coachIdle.current;
      if (t !== token.current) return;
      // Save again now that the last move's explanation and concepts are in.
      void persist();
      void runCoach(
        {
          type: 'summary',
          summary: {
            playerColor: playerColor.current,
            botElo: level.elo,
            result,
            accuracy,
            estimatedElo: eloForRecord,
            endReason: resultText,
            counts,
            keyMoments: worst.slice(0, 4).map((r) => ({
              moveNumber: Math.floor(r.ply / 2) + 1,
              san: r.san,
              grade: r.brief!.grade.grade,
              winDrop: r.brief!.grade.winDrop,
              bestSan: r.brief!.best?.san ?? null,
              concepts: r.concepts.length ? r.concepts : r.brief!.conceptHints,
            })),
            pgn: c.pgn(),
          },
        },
        (text) => patchFeed(id, { text }),
        (r) => patchFeed(id, { text: r.error ? `${r.text}\n${r.error}` : r.text, state: r.error ? 'error' : 'done' }),
      );
    },
    [patchFeed, runCoach, update],
  );

  // ---- bot -----------------------------------------------------------------------------------

  const botTurn = useCallback(async () => {
    const t = token.current;
    const c = chess.current;
    const exam = settingsRef.current.mode === 'exam';
    update((s) => ({ ...s, phase: 'bot-thinking', hintLevel: 0 }));
    const fenBefore = c.fen();
    const level = levelByNumber(settingsRef.current.level);
    let evalBefore = botEval.current?.fen === fenBefore ? botEval.current : null;
    const [uci] = await Promise.all([
      chooseBotMove(botEngine.current!, fenBefore, level, sharedMaia()),
      new Promise((r) => setTimeout(r, 450)),
    ]);
    if (t !== token.current) return;
    const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    const fenAfter = c.fen();
    const ply = gameRef.current.records.length;
    const over = gameOverReason(c);
    playSound(c.isCheck() ? 'check' : mv.captured ? 'capture' : mv.isKingsideCastle() || mv.isQueensideCastle() ? 'castle' : 'move');
    const rec: MoveRecord = {
      ply,
      color: mv.color,
      isPlayer: false,
      san: mv.san,
      uci,
      fenBefore,
      fenAfter,
      bestUci: null,
      brief: null,
      coachText: '',
      coachState: 'idle',
      coachError: null,
      moreText: '',
      moreState: 'idle',
      concepts: [],
    };
    update((s) => ({
      ...s,
      phase: over ? 'grading' : 'player',
      fen: fenAfter,
      currentEval: null,
      records: [...s.records, rec],
      feed: exam ? s.feed : [...s.feed, { id: feedId.current++, kind: 'move', ply }],
    }));

    if (!evalBefore) evalBefore = await analysis.current!.analyze(fenBefore);
    const afterPromise = analysis.current!.analyze(fenAfter);
    if (!over) setPlayerEval(fenAfter, afterPromise);
    const evalAfter = await afterPromise;
    if (t !== token.current) return;
    const brief = buildMoveBrief({
      kind: 'bot-move',
      playerColor: playerColor.current,
      fenBefore,
      uci,
      plyIndex: ply,
      evalBefore,
      evalAfter,
      gameOver: over,
    });
    patchRecord(ply, { brief, bestUci: evalBefore.lines[0]?.uci ?? null });
    // Only comment on the bot's move if the player has not already answered it.
    if (!exam && gameRef.current.records.length === ply + 1) coachMove(ply, true);
    if (over) void finishGame(false);
  }, [coachMove, finishGame, patchRecord, setPlayerEval, update]);

  // ---- player --------------------------------------------------------------------------------

  const playerMove = useCallback(
    async (uci: string) => {
      const s = gameRef.current;
      if (s.phase !== 'player' || s.viewPly !== null) return;
      const t = token.current;
      const c = chess.current;
      const exam = settingsRef.current.mode === 'exam';
      const fenBefore = c.fen();
      let mv;
      try {
        mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      } catch {
        update((st) => ({ ...st }));
        return;
      }
      const fenAfter = c.fen();
      const ply = s.records.length;
      const over = gameOverReason(c);
      playSound(c.isCheck() ? 'check' : mv.captured ? 'capture' : mv.isKingsideCastle() || mv.isQueensideCastle() ? 'castle' : 'move');
      const rec: MoveRecord = {
        ply,
        color: mv.color,
        isPlayer: true,
        san: mv.san,
        uci,
        fenBefore,
        fenAfter,
        bestUci: null,
        brief: null,
        coachText: '',
        coachState: 'idle',
        coachError: null,
        moreText: '',
        moreState: 'idle',
        concepts: [],
      };
      // A reply still being written about the bot's last move is no longer the latest news.
      coachCtl.current?.abort();
      update((st) => ({
        ...st,
        phase: 'grading',
        fen: fenAfter,
        hintLevel: 0,
        currentEval: null,
        records: [...st.records, rec],
        feed: exam ? st.feed : [...st.feed, { id: feedId.current++, kind: 'move', ply }],
      }));

      const before = playerEval.current?.fen === fenBefore ? playerEval.current.promise : analysis.current!.analyze(fenBefore);
      const evalBefore = await before;
      const evalAfter = await analysis.current!.analyze(fenAfter);
      if (t !== token.current) return;
      botEval.current = evalAfter;
      const brief = buildMoveBrief({
        kind: 'player-move',
        playerColor: playerColor.current,
        fenBefore,
        uci,
        plyIndex: ply,
        evalBefore,
        evalAfter,
        gameOver: over,
      });
      patchRecord(ply, { brief, bestUci: evalBefore.lines[0]?.uci ?? null });
      if (!exam) {
        if (settingsRef.current.detail !== 'off') {
          if (brief.grade.grade === 'blunder' || brief.grade.grade === 'mistake') playSound('mistake');
          else if (brief.grade.grade === 'brilliant') playSound('brilliant');
        }
        coachMove(ply, true);
      }
      if (over) {
        void finishGame(false);
      } else if (exam) {
        void botTurn();
      } else {
        update((st) => ({ ...st, phase: 'await-continue' }));
      }
    },
    [botTurn, coachMove, finishGame, patchRecord, update],
  );

  const takeBack = useCallback(() => {
    const s = gameRef.current;
    if (settingsRef.current.mode === 'exam') return;
    if (s.phase !== 'player' && s.phase !== 'await-continue') return;
    if (!s.records.some((r) => r.isPlayer)) return;
    token.current++;
    coachCtl.current?.abort();
    const c = chess.current;
    let n = s.records.length;
    let removed: MoveRecord | null = null;
    while (n > 0 && !removed) {
      n--;
      c.undo();
      if (s.records[n].isPlayer) removed = s.records[n];
    }
    const fen = c.fen();
    const cut = s.feed.findIndex((f) => f.kind === 'move' && f.ply >= n);
    update((st) => ({
      ...st,
      phase: 'player',
      fen,
      records: st.records.slice(0, n),
      feed: cut >= 0 ? st.feed.slice(0, cut) : st.feed,
      currentEval: null,
      hintLevel: 0,
      viewPly: null,
    }));
    botEval.current = null;
    setPlayerEval(fen, analysis.current!.analyze(fen));
  }, [setPlayerEval, update]);

  // ---- hints, questions, deeper explanations --------------------------------------------------

  const hint = useCallback(async () => {
    const s = gameRef.current;
    if (s.phase !== 'player' || settingsRef.current.mode === 'exam' || !playerEval.current) return;
    const t = token.current;
    const fen = playerEval.current.fen;
    const ev = await playerEval.current.promise;
    if (t !== token.current || !ev.lines[0] || gameRef.current.phase !== 'player') return;
    const level = Math.min(4, gameRef.current.hintLevel + 1);
    if (level === gameRef.current.hintLevel) return;
    const best = ev.lines[0];
    const id = feedId.current++;
    const fixed: Record<number, string> = {
      2: 'Quân cần đi đang được khoanh trên bàn cờ. Thử tìm xem nó nên tới đâu.',
      3: 'Mũi tên xanh trên bàn cờ chỉ nước nên đi. Trước khi đi, hãy tự trả lời: vì sao nước đó tốt?',
      4: `Nước tốt nhất là **${best.san}**. Biến chính: ${best.pv.join(' ')}`,
    };
    update((st) => ({
      ...st,
      hintLevel: level,
      feed: [...st.feed, { id, kind: 'hint', level, text: fixed[level] ?? '', state: level === 1 ? 'streaming' : 'done', fen, pvs: level === 4 ? [best.pv] : [] }],
    }));
    if (level === 1) {
      void runCoach(
        { type: 'hint', fen, playerColor: playerColor.current, best: toBriefLine(fen, best), features: analyzePosition(fen) },
        (text) => patchFeed(id, { text }),
        (r) => patchFeed(id, { text: r.error ?? r.text, state: r.error ? 'error' : 'done' }),
      );
    }
  }, [patchFeed, runCoach, update]);

  /** Puts a question about the current position to the coach; `shown` is what the card displays. */
  const askCoach = useCallback(
    async (shown: string, q: string) => {
      const s = gameRef.current;
      if (!q || s.phase === 'setup') return;
      const fen = chess.current.fen();
      const id = feedId.current++;
      update((st) => ({ ...st, feed: [...st.feed, { id, kind: 'qa', question: shown, text: '', state: 'streaming', fen }] }));
      let ev: PositionEval | null = null;
      if (playerEval.current?.fen === fen) ev = await playerEval.current.promise;
      else if (botEval.current?.fen === fen) ev = botEval.current;
      else ev = await analysis.current!.analyze(fen);
      void runCoach(
        {
          type: 'ask',
          question: q,
          fen,
          playerColor: playerColor.current,
          lines: ev.lines.map((l) => toBriefLine(fen, l)),
          features: analyzePosition(fen),
          recent: s.records.slice(-6).map((r) => ({
            moveNumber: Math.floor(r.ply / 2) + 1,
            byPlayer: r.isPlayer,
            san: r.san,
            grade: r.brief?.grade.grade ?? null,
            facts: describeLineFacts(r.fenBefore, r.uci),
            best: r.brief?.best ?? null,
          })),
        },
        (text) => patchFeed(id, { text }),
        (r) => patchFeed(id, { text: r.error ?? r.text, state: r.error ? 'error' : 'done' }),
      );
    },
    [patchFeed, runCoach, update],
  );

  const ask = useCallback(() => {
    const q = question.trim();
    if (!q) return;
    setQuestion('');
    void askCoach(q, q);
  }, [askCoach, question]);

  /** Explains the position (who is better, why, what to aim for) without handing over a move. */
  const analyzeNow = useCallback(() => {
    const myTurn = gameRef.current.phase === 'player';
    void askCoach(
      'Phân tích thế cờ hiện tại',
      'Phân tích thế cờ hiện tại bằng tối đa 4 gạch đầu dòng ngắn: bên nào đang hơn và vì sao, điểm mạnh và điểm yếu chính của mỗi bên, kế hoạch nên theo.' +
        (myTurn ? ' Không nêu nước đi cụ thể nào cho người chơi, chỉ nói ý tưởng và kế hoạch.' : ''),
    );
  }, [askCoach]);

  /** Shows the engine's best move outright, with the reason. */
  const bestMoveNow = useCallback(async () => {
    const s = gameRef.current;
    if (s.phase !== 'player' || settingsRef.current.mode === 'exam' || !playerEval.current) return;
    const t = token.current;
    const ev = await playerEval.current.promise;
    const best = ev.lines[0];
    if (t !== token.current || !best || gameRef.current.phase !== 'player') return;
    update((st) => ({ ...st, hintLevel: 4 }));
    void askCoach(
      `Nước tốt nhất: ${best.san}`,
      `Nước tốt nhất ở đây là ${best.san} (biến chính: ${best.pv.join(' ')}). Giải thích trong tối đa 3 câu vì sao nó tốt nhất và nó dẫn tới kế hoạch gì.`,
    );
  }, [askCoach, update]);

  const explainMore = useCallback(
    (ply: number) => {
      const rec = gameRef.current.records[ply];
      if (!rec?.brief) return;
      patchRecord(ply, { moreState: 'streaming', moreText: '' });
      void runCoach(
        { type: 'explain-more', brief: rec.brief },
        (text) => patchRecord(ply, { moreText: text }),
        (r) => patchRecord(ply, { moreText: r.error ?? r.text, moreState: r.error ? 'error' : 'done' }),
      );
    },
    [patchRecord, runCoach],
  );

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    saveSettings(next);
  }, []);
  const setDetail = useCallback((detail: Settings['detail']) => patchSettings({ detail }), [patchSettings]);

  // "Tự động": the bot answers by itself shortly after your move has been graded, long enough to
  // see the note appear.
  useEffect(() => {
    if (!settings.autoBot || settings.mode === 'exam' || game.phase !== 'await-continue') return;
    const t = window.setTimeout(() => {
      if (gameRef.current.phase === 'await-continue') void botTurn();
    }, 800);
    return () => window.clearTimeout(t);
  }, [settings.autoBot, settings.mode, game.phase, game.records.length, botTurn]);

  // ---- game lifecycle ------------------------------------------------------------------------

  const startGame = useCallback(
    (next: Settings) => {
      saveSettings(next);
      setSettings(next);
      settingsRef.current = next;
      token.current++;
      coachCtl.current?.abort();
      if (sessionId.current) resetCoach(sessionId.current);
      sessionId.current = crypto.randomUUID();
      setSavedGameId(null);
      startedAt.current = new Date().toISOString();
      chess.current = new Chess();
      playerColor.current = next.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : next.color;
      botEval.current = null;
      playerEval.current = null;
      analysis.current?.newGame();
      botEngine.current?.newGame();
      const fen = chess.current.fen();
      update(() => ({ ...START, phase: 'player', fen }));
      playSound('start');
      if (playerColor.current === 'w') setPlayerEval(fen, analysis.current!.analyze(fen));
      else void botTurn();
    },
    [botTurn, setPlayerEval, update],
  );

  const toSetup = useCallback(() => {
    token.current++;
    coachCtl.current?.abort();
    update(() => START);
  }, [update]);

  const resign = useCallback(() => {
    const s = gameRef.current;
    if (s.phase === 'setup' || s.phase === 'over') return;
    if (!window.confirm('Bạn chắc chắn muốn xin thua ván này?')) return;
    token.current++;
    void finishGame(true);
  }, [finishGame]);

  // Tab / Space lets the bot reply.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' && e.key !== ' ') return;
      if (viewRef.current !== 'play') return;
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
      if (gameRef.current.phase !== 'await-continue') return;
      if (typing && e.key === ' ') return;
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur?.();
      void botTurn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [botTurn]);

  // ---- view ----------------------------------------------------------------------------------

  const exam = settings.mode === 'exam';
  const level = levelByNumber(settings.level);
  const viewed = game.viewPly !== null ? game.records[game.viewPly] : null;
  const last = game.records[game.records.length - 1] ?? null;
  const shown = viewed ?? last;
  const boardFen = viewed ? viewed.fenAfter : game.fen;

  const arrows = useMemo<Arrow[]>(() => {
    const out: Arrow[] = [];
    const showAnalysis = !exam || game.phase === 'over';
    if (showAnalysis && shown?.isPlayer && shown.brief?.best && shown.bestUci && (viewed || game.phase === 'await-continue' || game.phase === 'over')) {
      out.push({ from: shown.bestUci.slice(0, 2), to: shown.bestUci.slice(2, 4), brush: 'green' });
    }
    if (!viewed && game.phase === 'player' && game.currentEval?.lines[0]) {
      const u = game.currentEval.lines[0].uci;
      if (game.hintLevel === 2) out.push({ from: u.slice(0, 2), brush: 'yellow' });
      if (game.hintLevel >= 3) out.push({ from: u.slice(0, 2), to: u.slice(2, 4), brush: 'green' });
    }
    return out;
  }, [exam, game.currentEval, game.hintLevel, game.phase, shown, viewed]);

  const lastMove = useMemo<[string, string] | null>(
    () => (shown ? [shown.uci.slice(0, 2), shown.uci.slice(2, 4)] : null),
    [shown],
  );

  // Resting the pointer on a move or square in the coach's text shows it on the board, in the
  // position it belongs to.
  const hoverElsewhere = !!hover?.fen && hover.fen !== boardFen;
  const shownFen = hoverElsewhere ? hover!.fen! : boardFen;
  // The grade of the move on the board, shown wherever its notes are shown.
  const gradeKey = shown?.brief?.grade.grade;
  const badge = useMemo(() => {
    if (!gradeKey || !shown || hoverElsewhere || !((!exam && settings.detail !== 'off') || game.phase === 'over')) return null;
    const g = GRADE_INFO[gradeKey];
    return { square: shown.uci.slice(2, 4), symbol: g.symbol, color: g.color };
  }, [gradeKey, shown, hoverElsewhere, exam, settings.detail, game.phase]);
  const shownArrows = useMemo<Arrow[]>(
    () => (hover ? (hoverElsewhere ? hover.arrows : [...arrows, ...hover.arrows]) : arrows),
    [arrows, hover, hoverElsewhere],
  );
  const recordCount = game.records.length;
  // Keep the newest move in sight without the list ever changing size.
  const moveListEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = moveListEl.current;
    if (el && game.viewPly === null) el.scrollTop = el.scrollHeight;
  }, [recordCount, game.viewPly]);
  useEffect(() => setHover(null), [recordCount, game.phase]);

  // Player's winning chances for the bar: the newest figure we have.
  let playerWin = 50;
  const lastBrief = [...game.records].reverse().find((r) => r.brief)?.brief;
  if (viewed?.brief) playerWin = viewed.brief.playerWin;
  else if (lastBrief) playerWin = lastBrief.playerWin;

  const status: Record<Phase, string> = {
    setup: '',
    player: 'Lượt của bạn',
    grading: 'Đang chấm nước đi…',
    'await-continue': settings.autoBot ? 'Đối thủ sắp đi…' : 'Đọc phân tích xong, nhấn Space hoặc Tab để đối thủ đi',
    'bot-thinking': 'Đối thủ đang nghĩ…',
    over: game.resultText ?? 'Ván cờ kết thúc',
  };

  if (view.name === 'review') {
    return <Review gameId={view.id} onExit={() => setView({ name: 'play' })} />;
  }
  if (view.name === 'guide') {
    return <Guide onExit={() => setView({ name: 'play' })} initialLesson={view.lesson} exitLabel={game.phase === 'setup' ? '‹ Về sảnh' : '‹ Quay lại ván cờ'} provider={settings.provider} model={settings.model} />;
  }
  if (view.name === 'drills') {
    return <Drills onExit={() => setView({ name: 'play' })} provider={settings.provider} model={settings.model} />;
  }
  if (game.phase === 'setup') {
    return (
      <Setup
        initial={settings}
        onStart={startGame}
        onReview={(id) => setView({ name: 'review', id })}
        onDrills={() => setView({ name: 'drills' })}
        onGuide={openGuide}
      />
    );
  }

  // "Tắt" plays like a normal game: no evaluation bar, grades or notes until the game is over.
  const showBar = (!exam && settings.detail !== 'off') || game.phase === 'over';
  const pairs: MoveRecord[][] = [];
  for (const r of game.records) {
    if (r.color === 'w' || pairs.length === 0) pairs.push([r]);
    else pairs[pairs.length - 1].push(r);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Chess Learn AI</div>
        <div className="opponent">
          Đối thủ: <b>Level {level.level}</b> · ~{level.elo} Elo · {level.name}
          {exam && <span className="tag">Thi đấu</span>}
        </div>
        <div className={`status status-${game.phase}`}>{viewed ? 'Đang xem lại một nước cũ' : status[game.phase]}</div>
        <button className="book-btn" onClick={() => openGuide()} title="Mở cẩm nang: cách chơi, chiến thuật, chiến lược (ván cờ được giữ nguyên)">
          Cẩm nang
        </button>
        <SoundToggle />
      </header>

      <main className="layout">
        <section className="board-col">
          <div className="board-row">
            {showBar && (
              <div className={`evalbar side-${playerColor.current}`} title={`Cơ hội thắng của bạn: ${Math.round(playerWin)}%`}>
                <div className="evalbar-fill" style={{ height: `${playerWin}%` }} />
                <span className="evalbar-num">{Math.round(playerWin)}%</span>
              </div>
            )}
            <Board
              fen={shownFen}
              orientation={playerColor.current}
              interactive={game.phase === 'player' && !viewed && !hoverElsewhere}
              lastMove={hoverElsewhere ? null : lastMove}
              arrows={shownArrows}
              badge={badge}
              onMove={(uci) => void playerMove(uci)}
            />
          </div>

          <div className="controls">
            {viewed ? (
              <button className="primary" onClick={() => update((s) => ({ ...s, viewPly: null }))}>
                Về thế cờ hiện tại
              </button>
            ) : game.phase === 'await-continue' ? (
              <button className={`primary ${settings.autoBot ? '' : 'pulse'}`} onClick={() => void botTurn()}>
                Đối thủ đi {!settings.autoBot && <kbd>Space</kbd>}
              </button>
            ) : game.phase === 'over' ? (
              <>
                <button className="primary" onClick={toSetup}>
                  Ván mới
                </button>
                <button disabled={savedGameId !== sessionId.current} onClick={() => setView({ name: 'review', id: sessionId.current })} title="Đồ thị cơ hội thắng và nhận xét từng nước">
                  Xem lại ván
                </button>
              </>
            ) : (
              <button className="primary" disabled>
                {game.phase === 'player' ? 'Lượt của bạn' : game.phase === 'grading' ? 'Đang chấm…' : 'Đối thủ đang nghĩ…'}
              </button>
            )}
            {!exam && game.phase !== 'over' && (
              <>
                <button onClick={takeBack} disabled={(game.phase !== 'player' && game.phase !== 'await-continue') || !game.records.some((r) => r.isPlayer)}>
                  Đi lại
                </button>
              </>
            )}
            {game.phase !== 'over' && (
              <>
                <button onClick={resign}>Xin thua</button>
                <button onClick={toSetup}>Ván mới</button>
              </>
            )}
          </div>

          <div className="movelist" ref={moveListEl}>
            {pairs.map((pair, i) => (
              <div key={i} className="move-row">
                <span className="move-no">{Math.floor(pair[0].ply / 2) + 1}.</span>
                {pair[0].color === 'b' && <span className="move-cell empty">…</span>}
                {pair.map((r) => {
                  const g = r.brief && showBar ? GRADE_INFO[r.brief.grade.grade] : null;
                  return (
                    <button
                      key={r.ply}
                      className={`move-cell ${game.viewPly === r.ply ? 'active' : ''}`}
                      onClick={() => update((s) => ({ ...s, viewPly: r.ply === s.records.length - 1 ? null : r.ply }))}
                    >
                      {r.san}
                      {g && r.isPlayer && (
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
          {!(exam && game.phase !== 'over') && (
            <div className="side-head">
              <div className="detail-switch" role="group" aria-label="Cách đối thủ đi">
                <button className={!settings.autoBot ? 'selected' : ''} onClick={() => patchSettings({ autoBot: false })} title="Đọc phân tích xong, nhấn Space hoặc Tab để đối thủ đi">
                  Đối thủ: Space
                </button>
                <button className={settings.autoBot ? 'selected' : ''} onClick={() => patchSettings({ autoBot: true })} title="Đối thủ tự đi ngay sau khi nước của bạn được chấm">
                  Tự động
                </button>
              </div>
              <div className="detail-switch" role="group" aria-label="Mức phân tích">
                <button className={settings.detail === 'brief' ? 'selected' : ''} onClick={() => setDetail('brief')} title="Nhận xét ngắn, hiện ngay; AI chỉ nói thêm ở nước sai lầm hoặc thiên tài">
                  Sơ lược
                </button>
                <button className={settings.detail === 'deep' ? 'selected' : ''} onClick={() => setDetail('deep')} title="Coach AI giải thích từng nước">
                  Chuyên sâu
                </button>
                <button className={settings.detail === 'off' ? 'selected' : ''} onClick={() => setDetail('off')} title="Không hiện chấm điểm, thanh cơ hội thắng hay nhận xét trong lúc chơi; vẫn hỏi coach và xin gợi ý được">
                  Tắt
                </button>
              </div>
            </div>
          )}
          {exam && game.phase !== 'over' ? (
            <div className="feed">
              <div className="empty">
                Chế độ thi đấu: không có phân tích, gợi ý hay đi lại trong lúc chơi. Kết thúc ván bạn sẽ nhận được tổng kết và Elo ước lượng.
              </div>
            </div>
          ) : (
            <BoardHoverContext.Provider value={setHover}>
              <OpenGuideContext.Provider value={openGuide}>
              <CoachPanel
                feed={game.feed}
                records={game.records}
                canExplain={!exam}
                detail={settings.detail}
                onExplain={coachMove}
                onExplainMore={explainMore}
                onView={(ply) => update((s) => ({ ...s, viewPly: ply === s.records.length - 1 ? null : ply }))}
              />
              </OpenGuideContext.Provider>
            </BoardHoverContext.Provider>
          )}
          {!exam && game.phase !== 'over' && (
            <div className="tools">
              <button onClick={analyzeNow} disabled={!!viewed || game.phase === 'grading' || game.phase === 'bot-thinking'} title="Coach phân tích thế cờ: ai hơn, vì sao, kế hoạch">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
                Phân tích
              </button>
              <button onClick={() => void bestMoveNow()} disabled={!!viewed || game.phase !== 'player'} title="Xem ngay nước tốt nhất và lý do">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17h6M10 20.5h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.5-.9 1.200-.9 2v.5h-5.200v-.5c0-.8-.3-1.500-.9-2z" /></svg>
                Nước tốt nhất
              </button>
              <button onClick={() => void hint()} disabled={!!viewed || game.phase !== 'player' || game.hintLevel >= 4} title="Gợi ý tiết lộ dần qua 4 mức">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" /><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5" /></svg>
                Gợi ý{game.hintLevel > 0 ? ` ${game.hintLevel}/4` : ''}
              </button>
            </div>
          )}
          {!(exam && game.phase !== 'over') && (
            <form
              className="ask"
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Hỏi coach về thế cờ này… (vd: sao không ăn tốt e5?)"
              />
              <button type="submit" disabled={!question.trim()}>
                Hỏi
              </button>
            </form>
          )}
        </aside>
      </main>
    </div>
  );
}

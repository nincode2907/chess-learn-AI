// Checks handbook content: node scripts/verify-guide.mjs [src/guide/parts/file.ts ...]
// Without arguments it checks every file in src/guide/parts.
// - every FEN is valid, every move legal, every drawing names real squares
// - every `claim` and every quiz answer is confirmed by Stockfish
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const partsDir = join(root, 'src', 'guide', 'parts');
const files = process.argv.length > 2 ? process.argv.slice(2).map((f) => resolve(f)) : readdirSync(partsDir).filter((f) => f.endsWith('.ts')).map((f) => join(partsDir, f));
const DEPTH = 18;

// ---- engine ---------------------------------------------------------------------------------
const sf = spawn('node', [join(root, 'node_modules', 'stockfish', 'bin', 'stockfish-19-lite-single.js')]);
let buf = '';
let onLine = () => {};
sf.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    onLine(line);
  }
});
/** Top lines for the side to move: [{ uci, pawns }] where a mate is +/-100. */
function analyse(fen, multipv = 1) {
  return new Promise((done) => {
    const lines = new Map();
    onLine = (line) => {
      const m = /multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(line);
      if (m && !/(upper|lower)bound/.test(line)) {
        const pawns = m[2] === 'cp' ? Number(m[3]) / 100 : Number(m[3]) > 0 ? 100 : -100;
        lines.set(Number(m[1]), { uci: m[4], pawns });
      }
      if (line.startsWith('bestmove')) done([...lines.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]));
    };
    sf.stdin.write(`setoption name MultiPV value ${multipv}\nposition fen ${fen}\ngo depth ${DEPTH}\n`);
  });
}

// ---- checks ---------------------------------------------------------------------------------
const errors = [];
const SQ = /^[a-h][1-8]$/;
function checkDraw(where, draw) {
  for (const d of draw ?? []) {
    const [shape, colour] = d.split(':');
    const okShape = (shape.length === 2 && SQ.test(shape)) || (shape.length === 4 && SQ.test(shape.slice(0, 2)) && SQ.test(shape.slice(2)));
    if (!okShape || (colour !== undefined && !['green', 'red', 'blue', 'yellow'].includes(colour))) errors.push(`${where}: draw "${d}" không hợp lệ`);
  }
}
function board(where, fen) {
  try {
    return new Chess(fen);
  } catch (e) {
    errors.push(`${where}: FEN sai (${e.message}) — ${fen}`);
    return null;
  }
}
const need = (where, obj, keys) => {
  for (const k of keys) if (obj[k] === undefined || obj[k] === '' || (Array.isArray(obj[k]) && obj[k].length === 0)) errors.push(`${where}: thiếu "${k}"`);
};

const { CONCEPTS } = await import(pathToFileURL(join(root, 'src', 'core', 'concepts.ts')).href);
const conceptIds = new Set(CONCEPTS.map((c) => c.id));
const lessonIds = new Set();
let lessons = 0;
let engineChecks = 0;

for (const file of files) {
  const part = (await import(pathToFileURL(file).href)).default;
  if (!part?.lessons) {
    errors.push(`${file}: phải "export default" một GuidePart`);
    continue;
  }
  need(file, part, ['id', 'title', 'intro']);
  for (const lesson of part.lessons) {
    lessons++;
    const L = `${part.id}/${lesson.id}`;
    need(L, lesson, ['id', 'title', 'rule', 'why', 'examples', 'mistakes', 'ask']);
    if (lessonIds.has(lesson.id)) errors.push(`${L}: id bị trùng`);
    lessonIds.add(lesson.id);
    for (const c of lesson.concepts ?? []) if (!conceptIds.has(c)) errors.push(`${L}: concept "${c}" không có trong concepts.ts`);

    for (const [i, ex] of (lesson.examples ?? []).entries()) {
      const E = `${L} ví dụ ${i + 1} "${ex.title}"`;
      need(E, ex, ['title', 'fen', 'note']);
      checkDraw(E, ex.draw);
      const b = board(E, ex.fen);
      if (!b) continue;
      let ok = true;
      for (const [j, step] of (ex.moves ?? []).entries()) {
        checkDraw(`${E} nước ${j + 1}`, step.draw);
        try {
          b.move(step.san);
        } catch {
          errors.push(`${E}: nước ${j + 1} "${step.san}" không hợp lệ. Hợp lệ: ${b.moves().join(' ')}`);
          ok = false;
          break;
        }
      }
      if (ok && ex.claim) {
        engineChecks++;
        let pawns;
        if (b.isCheckmate()) pawns = -100;
        else if (b.isGameOver()) pawns = 0;
        else pawns = (await analyse(b.fen()))[0].pawns;
        const forSide = b.turn() === ex.claim.side ? pawns : -pawns;
        if (forSide < ex.claim.pawns) errors.push(`${E}: claim ${ex.claim.side} >= ${ex.claim.pawns} nhưng Stockfish cho ${forSide.toFixed(2)}`);
      }
    }

    for (const [i, q] of (lesson.quiz ?? []).entries()) {
      const Q = `${L} bài thử ${i + 1}`;
      need(Q, q, ['fen', 'prompt', 'answers', 'hint', 'explain']);
      checkDraw(Q, q.draw);
      const b = board(Q, q.fen);
      if (!b) continue;
      const ucis = [];
      for (const san of q.answers ?? []) {
        const c = new Chess(q.fen);
        try {
          const m = c.move(san);
          ucis.push(m.from + m.to + (m.promotion ?? ''));
        } catch {
          errors.push(`${Q}: đáp án "${san}" không hợp lệ. Hợp lệ: ${b.moves().join(' ')}`);
        }
      }
      if (q.engineCheck !== false && ucis.length) {
        engineChecks++;
        const top = await analyse(q.fen, 4);
        const main = top.find((l) => l.uci === ucis[0]);
        const bestSan = (() => {
          const c = new Chess(q.fen);
          return c.move({ from: top[0].uci.slice(0, 2), to: top[0].uci.slice(2, 4), promotion: top[0].uci[4] }).san;
        })();
        if (!main || top[0].pawns - main.pawns > 0.5) {
          errors.push(`${Q}: Stockfish chọn ${bestSan} (${top[0].pawns.toFixed(2)}), đáp án "${q.answers[0]}" ${main ? `chỉ được ${main.pawns.toFixed(2)}` : 'không nằm trong 4 nước đầu'}`);
        }
        // A puzzle should have one clearly best idea: warn when an unlisted move is just as good.
        const rival = top.find((l) => !ucis.includes(l.uci) && top[0].pawns - l.pawns < 0.5 && top[0].pawns < 100);
        if (rival && main) console.warn(`  cảnh báo ${Q}: nước ${rival.uci} cũng tốt ngang (${rival.pawns.toFixed(2)}) nhưng không nằm trong answers`);
      }
    }
  }
}

// The one-page summary must point at real lessons (only meaningful when every part was loaded).
if (process.argv.length <= 2) {
  const { CHEATSHEET } = await import(pathToFileURL(join(root, 'src', 'guide', 'cheatsheet.ts')).href);
  for (const g of CHEATSHEET) for (const r of g.rules) if (r.lesson && !lessonIds.has(r.lesson)) errors.push(`cheatsheet "${g.title}": không có bài "${r.lesson}"`);
}

sf.kill();
if (errors.length) {
  console.error(`\n${errors.length} lỗi:\n` + errors.map((e) => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`OK — ${files.length} file, ${lessons} bài, ${engineChecks} lần Stockfish kiểm.`);

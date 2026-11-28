// Puts the Maia-3 model and the ONNX Runtime files it needs into public/engine.
// Runs before `npm run dev` / `npm run build`; does nothing when everything is already there.
import { copyFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engineDir = join(root, 'public', 'engine');
const ortDir = join(engineDir, 'ort');
const MODEL_URL = 'https://raw.githubusercontent.com/CSSLab/maia-platform-frontend/main/public/maia3/maia3_simplified.onnx';
const MODEL_FILE = join(engineDir, 'maia3_simplified.onnx');
const MODEL_MIN_BYTES = 40_000_000;

const size = (p) => stat(p).then((s) => s.size, () => 0);

await mkdir(ortDir, { recursive: true });
for (const f of ['ort.wasm.min.js', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs']) {
  const src = join(root, 'node_modules', 'onnxruntime-web', 'dist', f);
  if ((await size(src)) !== (await size(join(ortDir, f)))) await copyFile(src, join(ortDir, f));
}

if ((await size(MODEL_FILE)) < MODEL_MIN_BYTES) {
  console.log('Đang tải model Maia-3 (~46 MB, chỉ lần đầu)…');
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length < MODEL_MIN_BYTES) throw new Error(`file quá nhỏ (${bytes.length} byte)`);
    await writeFile(MODEL_FILE + '.part', bytes);
    await rename(MODEL_FILE + '.part', MODEL_FILE);
    console.log('Đã tải xong Maia-3.');
  } catch (err) {
    // Not fatal: the bot falls back to Stockfish for the low levels.
    console.warn(`Không tải được Maia-3 (${err.message}). Bot level thấp sẽ tạm dùng Stockfish; chạy lại "npm run setup" khi có mạng.`);
  }
}

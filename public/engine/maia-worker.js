// Runs the Maia-3 network (ONNX) off the main thread.
//   in:  { type: 'init', modelUrl }
//        { type: 'run', id, tokens: ArrayBuffer(64*12 float32), eloSelf, eloOppo }
//   out: { type: 'ready' } | { type: 'error', message, id? } | { type: 'result', id, logits: ArrayBuffer }
importScripts('ort/ort.wasm.min.js');

ort.env.wasm.wasmPaths = new URL('ort/', self.location.href).href;
ort.env.wasm.numThreads = 1;

let session = null;

self.onmessage = async (e) => {
  const msg = e.data;
  try {
    if (msg.type === 'init') {
      const res = await fetch(msg.modelUrl);
      const type = res.headers.get('content-type') || '';
      if (!res.ok || type.includes('text/html')) throw new Error('Chưa có file model Maia-3');
      const buffer = await res.arrayBuffer();
      // 'basic' as on maiachess.com: 'all' shifts the move probabilities slightly.
      session = await ort.InferenceSession.create(buffer, { graphOptimizationLevel: 'basic' });
      postMessage({ type: 'ready' });
    } else if (msg.type === 'run') {
      if (!session) throw new Error('Maia chưa sẵn sàng');
      const result = await session.run({
        tokens: new ort.Tensor('float32', new Float32Array(msg.tokens), [1, 64, 12]),
        elo_self: new ort.Tensor('float32', Float32Array.from([msg.eloSelf]), [1]),
        elo_oppo: new ort.Tensor('float32', Float32Array.from([msg.eloOppo]), [1]),
      });
      const logits = new Float32Array(result.logits_move.data);
      postMessage({ type: 'result', id: msg.id, logits: logits.buffer }, [logits.buffer]);
    }
  } catch (err) {
    postMessage({ type: 'error', id: msg.id, message: String((err && err.message) || err) });
  }
};

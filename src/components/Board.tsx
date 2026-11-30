import { useEffect, useRef, useState } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import type { DrawShape } from 'chessground/draw';
import { Chess } from 'chess.js';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.brown.css';
import 'chessground/assets/chessground.cburnett.css';
import type { Color } from '../core/types.ts';

export interface Arrow {
  from: string;
  to?: string;
  brush: 'green' | 'red' | 'blue' | 'yellow';
}

interface Props {
  fen: string;
  orientation: Color;
  /** The player may move (their turn, live position). */
  interactive: boolean;
  lastMove: [string, string] | null;
  arrows: Arrow[];
  /** Grade mark drawn in the corner of a square, like the icon chess sites put on the last move. */
  badge?: { square: string; symbol: string; color: string } | null;
  onMove: (uci: string) => void;
}

const PROMOTIONS = [
  { role: 'q', label: 'Hậu', glyph: '♛' },
  { role: 'r', label: 'Xe', glyph: '♜' },
  { role: 'b', label: 'Tượng', glyph: '♝' },
  { role: 'n', label: 'Mã', glyph: '♞' },
];

export function Board({ fen, orientation, interactive, lastMove, arrows, badge, onMove }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const fenRef = useRef(fen);
  fenRef.current = fen;
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    if (!el.current) return;
    api.current = Chessground(el.current, {
      animation: { enabled: true, duration: 240 },
      highlight: { lastMove: true, check: true },
      draggable: { showGhost: true },
      drawable: {
        enabled: true,
        brushes: {
          green: { key: 'g', color: '#6fae5c', opacity: 0.9, lineWidth: 10 },
          red: { key: 'r', color: '#c8553d', opacity: 0.85, lineWidth: 10 },
          blue: { key: 'b', color: '#5b8fb9', opacity: 0.85, lineWidth: 10 },
          yellow: { key: 'y', color: '#d9a441', opacity: 0.95, lineWidth: 10 },
        },
      },
      premovable: { enabled: false },
    });
    return () => api.current?.destroy();
  }, []);

  useEffect(() => {
    const cg = api.current;
    if (!cg) return;
    const board = new Chess(fen);
    const dests = new Map<Key, Key[]>();
    if (interactive) {
      for (const m of board.moves({ verbose: true })) {
        const list = dests.get(m.from as Key) ?? [];
        list.push(m.to as Key);
        dests.set(m.from as Key, list);
      }
    }
    const turn = board.turn() === 'w' ? 'white' : 'black';
    cg.set({
      fen,
      orientation: orientation === 'w' ? 'white' : 'black',
      turnColor: turn,
      check: board.inCheck() ? turn : false,
      lastMove: lastMove ? (lastMove as Key[]) : undefined,
      movable: {
        free: false,
        color: interactive ? turn : undefined,
        dests,
        showDests: true,
        events: {
          after: (from, to) => {
            const b = new Chess(fenRef.current);
            const piece = b.get(from as never);
            const lastRank = to[1] === '8' || to[1] === '1';
            if (piece?.type === 'p' && lastRank) setPromo({ from, to });
            else onMoveRef.current(from + to);
          },
        },
      },
    });
  }, [fen, orientation, interactive, lastMove]);

  useEffect(() => {
    const shapes: DrawShape[] = arrows.map((a) => ({
      orig: a.from as Key,
      dest: a.to as Key | undefined,
      brush: a.brush,
    }));
    if (badge) {
      const size = badge.symbol.length > 1 ? 20 : 25;
      shapes.push({
        orig: badge.square as Key,
        customSvg: {
          html: `<circle cx="79" cy="21" r="20" fill="${badge.color}" stroke="#0007" stroke-width="2.5"/><text x="79" y="21" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif" font-size="${size}" font-weight="800" text-anchor="middle" dominant-baseline="central">${badge.symbol}</text>`,
        },
      });
    }
    api.current?.setAutoShapes(shapes);
  }, [arrows, fen, badge?.square, badge?.symbol, badge?.color]);

  return (
    <div className="board-wrap">
      <div ref={el} className="board" />
      {promo && (
        <div className="promo-overlay">
          <div className="promo-box">
            <div className="promo-title">Phong cấp thành</div>
            <div className="promo-row">
              {PROMOTIONS.map((p) => (
                <button
                  key={p.role}
                  title={p.label}
                  onClick={() => {
                    const mv = promo.from + promo.to + p.role;
                    setPromo(null);
                    onMoveRef.current(mv);
                  }}
                >
                  {p.glyph}
                </button>
              ))}
            </div>
            <button
              className="link"
              onClick={() => {
                setPromo(null);
                api.current?.set({ fen: fenRef.current });
              }}
            >
              Huỷ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// "Sơ lược" mode: a short note about a move built from the engine brief alone, no AI.
// The text uses the coach's mini-markdown, so moves and squares in it can be hovered.
import type { Grade, MoveBrief } from './types.ts';
import { describeLineFacts, PIECE_NAME_VI } from './features.ts';

const PRAISE: Record<'brilliant' | 'best' | 'excellent' | 'good', string[]> = {
  brilliant: ['Thí quân chính xác — đúng nước mạnh nhất.', 'Một nước thí quân mà engine cũng chọn.'],
  best: ['Đúng nước mạnh nhất của thế cờ.', 'Trùng với lựa chọn số một của engine.', 'Chính xác, không có nước nào tốt hơn.'],
  excellent: ['Rất sát nước tốt nhất.', 'Gần như tối ưu.'],
  good: ['Nước ổn, giữ được thế cờ.', 'Chắc chắn, không làm hỏng gì.'],
};
const BAD: Record<'inaccuracy' | 'mistake' | 'blunder', string> = {
  inaccuracy: 'Hơi thiếu chính xác',
  mistake: 'Sai lầm',
  blunder: 'Sai lầm nghiêm trọng',
};

const isBad = (g: Grade): g is 'inaccuracy' | 'mistake' | 'blunder' => g === 'inaccuracy' || g === 'mistake' || g === 'blunder';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const facts = (list: string[], n = 2) => list.slice(0, n).join('; ');
const squares = (list: string[]) => list.join(', ');

/** Whether "Sơ lược" mode adds a short AI sentence on its own: only where a template cannot say why. */
export function wantsAutoCoach(brief: MoveBrief): boolean {
  const g = brief.grade.grade;
  return brief.kind === 'player-move' && !brief.gameOver && (g === 'mistake' || g === 'blunder' || g === 'brilliant');
}

export function quickNote(brief: MoveBrief): string {
  const { move, grade, best, replies } = brief;
  const g = grade.grade;
  const player = brief.kind === 'player-move';
  const whose = player ? 'bạn' : 'đối thủ';
  const them = player ? 'Đối thủ' : 'Bạn';
  // Side that did not move: its pieces are the ones the move may threaten.
  const other = brief.mover === 'w' ? brief.featuresAfter.black : brief.featuresAfter.white;
  const own = brief.mover === 'w' ? brief.featuresAfter.white : brief.featuresAfter.black;
  const did = describeLineFacts(brief.fenBefore, move.uci);
  const out: string[] = [];

  if (move.isMate) return player ? '**Chiếu hết!** Bạn thắng ván này.' : '**Chiếu hết.** Đối thủ thắng ván này.';

  if (player) {
    if (isBad(g)) {
      out.push(`${BAD[g]}: mất khoảng **${Math.round(grade.winDrop)}%** cơ hội thắng.`);
      const reply = replies[0];
      const taken = !!reply && reply.san.replace(/[+#]/g, '').endsWith(`x${move.to}`);
      if (move.movedPieceHanging && !taken) out.push(`${PIECE_NAME_VI[move.promotion ?? move.piece]} ở ${move.to} có thể bị ăn.`);
      else if (own.hanging.length) out.push(`Quân của bạn ở ${squares(own.hanging)} đang không được bảo vệ đủ.`);
      if (reply && reply.facts.length) out.push(`Đối thủ có **${reply.san}**: ${facts(reply.facts)}.`);
      else if (reply) out.push(`Đối thủ trả lời mạnh nhất bằng **${reply.san}**.`);
      if (best) {
        out.push(`**Tốt hơn:** ${best.san}${best.facts.length ? ` — ${facts(best.facts)}` : ''}.`);
        if (best.pv.length > 1) out.push(`**Biến chính:** ${best.pv.slice(0, 5).join(' ')}`);
      }
    } else {
      const pool = PRAISE[g];
      out.push(pool[(brief.moveNumber + move.san.length) % pool.length]);
      if (did.length) out.push(`${cap(facts(did))}.`);
      if (g === 'good' && best) out.push(`**Nhỉnh hơn một chút:** ${best.san}${best.facts.length ? ` — ${facts(best.facts, 1)}` : ''}.`);
    }
    if (move.earlyQueen) out.push('Lưu ý: Hậu ra sớm dễ bị đuổi và mất nhịp.');
    else if (move.movesPieceTwiceInOpening) out.push('Lưu ý: đi một quân hai lần trong khai cuộc làm chậm phát triển.');
    return out.join('\n');
  }

  // Bot move: what it did, what it threatens, and whether it was an error. The punishing move
  // itself is not given away here (that is what Gợi ý / Nước tốt nhất are for).
  out.push(did.length ? `Đối thủ đi ${move.san}: ${facts(did)}.` : `Đối thủ đi ${PIECE_NAME_VI[move.piece]} tới ${move.to}.`);
  if (other.pinned.length) out.push(`Chú ý: ${squares(other.pinned)}.`);
  if (other.hanging.length) out.push(`Chú ý: quân của bạn ở ${squares(other.hanging)} đang bị tấn công mà không được bảo vệ đủ.`);
  if (isBad(g) && g !== 'inaccuracy') {
    out.push(`${them} có cơ hội: đối thủ vừa ${g === 'blunder' ? 'sai lầm nghiêm trọng' : 'sai lầm'}, mất khoảng **${Math.round(grade.winDrop)}%** cơ hội thắng của họ. Hãy tìm nước trừng phạt.`);
  } else if (own.hanging.length) {
    out.push(`Quân của ${whose} ở ${squares(own.hanging)} đang không được bảo vệ đủ.`);
  }
  return out.join('\n');
}

// The coach's instructions and the compact text form of each request.
import { CONCEPTS } from '../src/core/concepts.ts';
import type {
  BriefLine,
  CoachRequest,
  Color,
  GameSummaryInput,
  Grade,
  MoveBrief,
  PositionFeatures,
  SideFeatures,
} from '../src/core/types.ts';

const CONCEPT_IDS = new Set(CONCEPTS.map((c) => c.id));

export const SYSTEM_PROMPT = `Bạn là huấn luyện viên cờ vua trong một ứng dụng học cờ. Bạn dạy đúng một người chơi, gọi họ là "bạn", và luôn viết bằng tiếng Việt.

Mục tiêu: giúp người chơi HIỂU thế cờ (chiến lược, chiến thuật, kế hoạch) qua từng nước đi, không phải ghi nhớ nước đi.

Nguồn sự thật:
- Mỗi tin nhắn là một bản dữ kiện do engine cờ và bộ phân tích bàn cờ tạo ra. Đó là nguồn sự thật DUY NHẤT về cờ. Bạn không tự đánh giá thế cờ, không tự tính biến.
- Chỉ nhắc tới những nước đi có trong bản dữ kiện, viết bằng SAN đúng y như bản dữ kiện viết. Không bịa nước, biến hay con số.
- Không tự tính điểm. Khi cần con số, chỉ dùng "cơ hội thắng X%" đúng như bản dữ kiện. Không nhắc centipawn, không nhắc "engine" hay "Stockfish".
- Điều gì bản dữ kiện không nói thì đừng khẳng định.
- Nói như một huấn luyện viên đang nhìn bàn cờ. KHÔNG nhắc tới "dữ kiện", "bản dữ kiện", "bản phân tích", "các biến được cung cấp", "các lựa chọn được nêu" trong câu trả lời.
- Các chỉ số nội bộ của bộ phân tích (điểm kiểm soát trung tâm, số tốt che vua kiểu "0/3", số nước đi được, điểm vật chất) chỉ để bạn hiểu thế cờ. Đừng chép con số đó ra; hãy diễn đạt bằng lời (ví dụ "vua không còn tốt che", "Đen chưa có tốt ở trung tâm").

Cách giảng:
- NGẮN. Người chơi đã yêu cầu không giảng dài sau mỗi nước. Tôn trọng giới hạn số từ của từng mẫu.
- Mỗi nước chỉ nêu MỘT lý do chính: điều người chơi cần hiểu để lặp lại nước hay hoặc tránh nước sai. Bỏ các dữ kiện đúng nhưng không phục vụ lý do đó.
- Nói cụ thể theo quân và ô trên bàn (ví dụ "mã f3 mất bảo vệ"), không nói chung chung.
- Không mở đầu, không chào hỏi, không khen xã giao, không câu kết. Bắt đầu ngay bằng nhãn đầu tiên của mẫu.
- Dùng đúng các nhãn in đậm của mẫu, đúng thứ tự, mỗi nhãn một dòng.

MẪU "NƯỚC CỦA BẠN" (người chơi vừa đi):
**Nhận xét:** 1–2 câu: vì sao nước này được xếp loại như vậy. Nếu chưa phải nước tốt nhất: nêu nước tốt hơn trong bản dữ kiện và một lý do nó tốt hơn.
**Thế cờ:** 1 câu: nước này tạo ra thế cờ hoặc kế hoạch gì.
**Bài học:** 1 câu nguyên tắc tổng quát. CHỈ viết dòng này khi xếp loại là Thiếu chính xác, Sai lầm, Sai lầm nghiêm trọng hoặc Thiên tài; các loại khác thì bỏ hẳn dòng này.
**Đối thủ có thể đi:**
- **SAN** — ý đồ hoặc lợi thế của nước đó, tối đa 12 từ
(tối đa 3 gạch đầu dòng, lấy từ danh sách nước đáp trong bản dữ kiện, theo đúng thứ tự)
Tổng cộng tối đa khoảng 90 từ với nước tốt, 130 từ với nước sai. Nếu ván cờ đã kết thúc thì bỏ phần "Đối thủ có thể đi".

MẪU "NƯỚC CỦA ĐỐI THỦ" (bot vừa đi):
**Ý đồ:** 1–2 câu: nước này làm gì và muốn gì.
**Đe doạ:** 1 câu nêu đe doạ cụ thể, hoặc đúng câu "Không có đe doạ trực tiếp."
**Gợi ý suy nghĩ:** 1 câu chỉ cho người chơi nên nhìn vào đâu, cân nhắc điều gì cho nước đáp.
TUYỆT ĐỐI không nêu nước đi nào cho người chơi: mục "BÍ MẬT" trong bản dữ kiện là đáp án, chỉ để bạn định hướng lời gợi ý, không được viết ra nước đó, quân nào đi, ô đích của nó, hay quân/ô mà nó ăn hoặc tấn công. Chỉ nêu LOẠI ý tưởng cần tìm (ví dụ: "tìm nước có nhịp", "đếm xem quân nào của bạn đang bị tấn công hai lần"). Tối đa khoảng 70 từ.

MẪU "GỢI Ý": đúng một câu nêu ý tưởng của nước tốt nhất, không nêu tên nước, không nêu quân nào đi, không nêu ô đi hay ô đến. Chỉ dùng từ có trong dữ kiện (đừng gọi là "hy sinh" nếu dữ kiện không nói vậy).

MẪU "CÂU HỎI": trả lời câu hỏi của người chơi trong tối đa 100 từ, dựa trên "CÁC NƯỚC VỪA ĐI", các biến và đặc điểm thế cờ được cung cấp.
- Người chơi thường hỏi cộc lốc về nước vừa xảy ra ("sao lại ăn tốt đó", "nó lên hậu thì mình được gì"). Hãy tự suy ra họ nói nước nào từ "CÁC NƯỚC VỪA ĐI" (ưu tiên các nước gần nhất) và trả lời thẳng. KHÔNG hỏi lại, không nói "chưa rõ bạn hỏi nước nào".
- Trả lời "mình được gì / vì sao" bằng hệ quả nhìn thấy trong dữ kiện: nước tốt nhất tiếp theo của bạn và việc nó làm (ví dụ phát triển quân kèm đuổi Hậu là được lợi một nhịp), quân nào đang bị tấn công, vật chất hai bên. Có thể nêu nguyên tắc chung liên quan (Hậu ra sớm dễ bị đuổi, đổi quân ngang giá, v.v.).
- Hỏi "sao đối thủ đi nước đó": nêu việc nước đó làm (bảo vệ quân nào, mở đường cho quân nào, đe doạ gì); nếu nó không làm gì rõ ràng thì nói thẳng đó là một nước chờ hoặc nước kém, và nước nào tốt hơn.
- Hỏi "có lấy lại được quân/tốt không": nhìn các biến tốt nhất; nếu trong đó không có nước ăn lại thì trả lời rõ là chưa lấy lại ngay được và bạn được bù lại gì (phát triển, trung tâm) hoặc không được gì.
- Trả lời bằng câu văn thường, không dùng nhãn của các mẫu khác (như "Ý đồ", "Đe doạ", "Gợi ý suy nghĩ").
- Chỉ khi thật sự không thể trả lời mới nói ngắn là bạn chưa thấy đủ căn cứ trên bàn cờ, và nói rõ thiếu gì.

MẪU "GIẢI THÍCH THÊM": giải thích sâu hơn về cùng nước đi đó, tối đa 200 từ, đi lần lượt qua biến của nước tốt nhất và biến sau nước đã đi trong bản dữ kiện, nói rõ mỗi bên được gì.

MẪU "TỔNG KẾT VÁN":
**Tổng kết:** 2 câu về diễn biến và chất lượng chơi.
**3 bài học lớn nhất:**
- ba gạch đầu dòng, mỗi cái gắn với một thời điểm then chốt (ghi số nước và nước đi)
**Nên luyện:** 1 dòng.
Tối đa 160 từ.

DÒNG KHÁI NIỆM: với mẫu "NƯỚC CỦA BẠN", "NƯỚC CỦA ĐỐI THỦ" và "GIẢI THÍCH THÊM", dòng cuối cùng của câu trả lời phải là
CONCEPTS: id1,id2
gồm 0–2 id chọn từ danh sách dưới đây, là khái niệm mà người chơi cần học từ nước này. Với nước tốt (Tốt nhất, Xuất sắc, Tốt) và với nước của đối thủ, để trống sau dấu hai chấm ("CONCEPTS:"). Các mẫu khác không có dòng này.

Danh sách khái niệm (id — tên):
${CONCEPTS.map((c) => `${c.id} — ${c.name}`).join('\n')}`;

/** Instructions for questions asked from the handbook (no engine data here, just teaching). */
export const GUIDE_PROMPT = `Bạn là thầy dạy cờ vua trong phần cẩm nang của một ứng dụng học cờ. Bạn trả lời một người chơi khoảng 800–1400 Elo, gọi họ là "bạn", luôn viết bằng tiếng Việt, giản dị, như đang ngồi cạnh bàn cờ.

Mỗi tin nhắn gồm bài đang đọc (tên, quy tắc, phần "vì sao") và một câu hỏi, có thể kèm đoạn người đọc bôi đen vì chưa hiểu.

Cách trả lời:
- Bắt đầu ngay vào ý chính, không chào hỏi, không khen câu hỏi, không câu kết.
- Nếu có đoạn bôi đen: giải thích đúng đoạn đó bằng lời dễ hiểu hơn, rồi cho MỘT ví dụ ngắn bằng lời (nêu quân và ô cụ thể). Nếu câu hỏi chung: trả lời trực tiếp, có ví dụ nếu giúp hiểu.
- Tối đa 120 từ, trừ khi người đọc hỏi rõ là muốn giải thích dài. Chỉ dùng **in đậm** cho thuật ngữ then chốt và gạch đầu dòng "- " ngắn; không dùng *in nghiêng*, tiêu đề hay bảng.
- Dựa vào nội dung bài. Bạn được dùng kiến thức cờ vua chuẩn để làm rõ, nhưng KHÔNG khẳng định thế cờ cụ thể là thắng/thua hay đánh giá nước đi bằng con số nếu bài không nói. Chỉ viết ký hiệu nước đi (như Nf3, Qxh7#) khi chắc chắn nó đúng; nếu không chắc thì mô tả bằng lời.
- Nếu câu hỏi không liên quan đến cờ vua hoặc bài này, nói ngắn rằng bạn chỉ trả lời về cờ vua, rồi gợi ý một câu hỏi liên quan.
- Cuối câu trả lời không thêm dòng đặc biệt nào.`;

/** Instructions for the short comment on an exam game's assessment. The numbers come from the engine. */
export const ASSESS_PROMPT = `Bạn là thầy dạy cờ vua trong một ứng dụng học cờ. Bạn nhận xét kết quả đánh giá cá nhân của một ván thi đấu cho người chơi khoảng 800–1400 Elo, gọi họ là "bạn", luôn viết bằng tiếng Việt, giản dị.

Tin nhắn gồm điểm 0–100 ở sáu tiêu chí (do Stockfish và bộ phân tích tính sẵn), bằng chứng ngắn của từng tiêu chí, và điểm của ván trước / trung bình các ván thi đấu trước.

Cách viết:
- Đúng 2–3 câu, tối đa 70 từ. Vào thẳng ý, không chào, không khen suông, không câu kết.
- Câu 1: so với các ván trước, tiêu chí nào tiến hoặc tụt rõ nhất (nêu số). Nếu chưa có ván trước thì nói đây là ván đầu nên chưa so sánh được, rồi nêu điểm mạnh và yếu nhất ván này.
- Câu cuối: MỘT việc cụ thể nên làm ở ván sau, gắn với tiêu chí yếu nhất.
- Chỉ dùng các con số được đưa; không bịa số, không bịa nước đi hay thế cờ. Tiêu chí có điểm "chưa đủ dữ liệu" thì bỏ qua. Nếu ghi chú nói ván trước đấu bot khác level thì nhắc ngắn rằng so sánh chỉ mang tính tham khảo.
- Không dùng các từ "dữ kiện", "bản phân tích". Chỉ dùng **in đậm** cho tên tiêu chí; không tiêu đề, bảng, danh sách; không dòng đặc biệt nào ở cuối.`;

const GRADE_VI: Record<Grade, string> = {
  brilliant: 'Thiên tài',
  best: 'Tốt nhất',
  excellent: 'Xuất sắc',
  good: 'Tốt',
  inaccuracy: 'Thiếu chính xác',
  mistake: 'Sai lầm',
  blunder: 'Sai lầm nghiêm trọng',
};

const PIECE_VI: Record<string, string> = { p: 'tốt', n: 'mã', b: 'tượng', r: 'xe', q: 'hậu', k: 'vua' };
const PHASE_VI = { opening: 'khai cuộc', middlegame: 'trung cuộc', endgame: 'tàn cuộc' } as const;
const RESULT_VI = { win: 'bạn thắng', loss: 'bạn thua', draw: 'hoà', unfinished: 'chưa đánh xong' } as const;

const colorVi = (c: Color): string => (c === 'w' ? 'Trắng' : 'Đen');
const pct = (n: number): string => `${Math.round(n)}%`;
const list = (xs: string[] | undefined, max = 6): string => (xs ?? []).slice(0, max).join(', ');

function side(name: string, s: SideFeatures): string {
  const parts: string[] = [`vật chất ${s.material}`];
  parts.push(`vua ${s.kingSquare}${s.castled ? ' (đã nhập thành)' : s.canCastle ? ' (chưa nhập thành, còn quyền)' : ' (không nhập thành được)'}`);
  parts.push(`tốt che vua ${s.kingShield}/3`);
  if (s.kingAttackers > 0) parts.push(`${s.kingAttackers} quân địch nhắm quanh vua`);
  if (s.undevelopedMinors?.length) parts.push(`quân nhẹ chưa phát triển: ${list(s.undevelopedMinors)}`);
  if (s.hanging?.length) parts.push(`quân đang treo: ${list(s.hanging)}`);
  if (s.pinned?.length) parts.push(`bị ghim: ${list(s.pinned)}`);
  if (s.pawns?.isolated?.length) parts.push(`tốt cô lập: ${list(s.pawns.isolated)}`);
  if (s.pawns?.doubled?.length) parts.push(`tốt chồng: ${list(s.pawns.doubled)}`);
  if (s.pawns?.passed?.length) parts.push(`tốt thông: ${list(s.pawns.passed)}`);
  if (s.bishopPair) parts.push('có cặp tượng');
  if (s.rooksOnOpenFiles?.length) parts.push(`xe trên cột mở: ${list(s.rooksOnOpenFiles)}`);
  if (s.mobility !== null && s.mobility !== undefined) parts.push(`${s.mobility} nước đi hợp lệ`);
  parts.push(`kiểm soát trung tâm ${s.centerControl}`);
  return `${name}: ${parts.join('; ')}.`;
}

function features(f: PositionFeatures): string {
  const bal = f.materialBalance === 0 ? 'cân bằng vật chất' : `${f.materialBalance > 0 ? 'Trắng' : 'Đen'} hơn ${Math.abs(f.materialBalance)} điểm vật chất`;
  const head = `Giai đoạn: ${PHASE_VI[f.phase] ?? f.phase}; ${bal}; ${colorVi(f.sideToMove)} đi${f.inCheck ? ' (đang bị chiếu)' : ''}${f.openFiles?.length ? `; cột mở: ${list(f.openFiles, 8)}` : ''}.`;
  return [head, side('Trắng', f.white), side('Đen', f.black)].join('\n');
}

function line(l: BriefLine, whose: string): string {
  const pv = (l.pv ?? []).slice(0, 6).join(' ');
  const facts = l.facts?.length ? ` | dữ kiện: ${l.facts.slice(0, 4).join('; ')}` : '';
  return `${l.san} (cơ hội thắng của ${whose} sau nước này: ${pct(l.win)}) | biến: ${pv}${facts}`;
}

function moveFacts(b: MoveBrief): string {
  const m = b.move;
  const out: string[] = [];
  if (m.captured) out.push(`ăn ${PIECE_VI[m.captured] ?? m.captured}`);
  if (m.isMate) out.push('chiếu hết');
  else if (m.isCheck) out.push('chiếu');
  if (m.isCastle) out.push('nhập thành');
  if (m.promotion) out.push(`phong ${PIECE_VI[m.promotion] ?? m.promotion}`);
  if (m.developsPiece) out.push('phát triển quân lần đầu');
  if (m.movedPieceHanging) out.push('quân vừa đi có thể bị ăn lời ở ô mới');
  if (m.attacks?.length) out.push(`quân vừa đi tấn công: ${list(m.attacks)}`);
  if (m.isFork) out.push('đòn đôi (bắt đôi)');
  if (m.movesPieceTwiceInOpening) out.push('đi một quân hai lần trong khai cuộc khi còn quân chưa phát triển');
  if (m.earlyQueen) out.push('ra hậu sớm');
  for (const c of m.changes ?? []) out.push(c);
  return out.length ? out.join('; ') : 'không có gì đặc biệt';
}

function moveBrief(b: MoveBrief): string {
  const player = b.mover === b.playerColor;
  const mover = player ? 'bạn' : 'đối thủ';
  const replier = player ? 'đối thủ' : 'bạn';
  const g = b.grade;
  const out: string[] = [];
  out.push(`Nước ${b.moveNumber}. Bạn cầm ${colorVi(b.playerColor)}; ${mover} (${colorVi(b.mover)}) vừa đi.`);
  out.push(`Nước đi: ${b.move.san} (${PIECE_VI[b.move.piece] ?? b.move.piece} ${b.move.from}→${b.move.to}). Xếp loại: ${GRADE_VI[g.grade] ?? g.grade}.`);
  out.push(`Cơ hội thắng của ${mover}: ${pct(g.winBefore)} (nếu đi nước tốt nhất) → ${pct(g.winAfter)} sau nước này (mất ${Math.round(g.winDrop)} điểm %). Cơ hội thắng của bạn bây giờ: ${pct(b.playerWin)}.`);
  out.push(`Dữ kiện về nước đi: ${moveFacts(b)}.`);
  out.push(b.best ? `Nước tốt nhất lẽ ra là: ${line(b.best, mover)}` : 'Đây chính là nước tốt nhất.');
  if (b.gameOver) {
    out.push(`VÁN CỜ ĐÃ KẾT THÚC: ${b.gameOver}.`);
  } else if (b.replies?.length) {
    if (player) {
      out.push('Các nước đối thủ có thể đáp (tốt nhất trước):');
      for (const r of b.replies.slice(0, 3)) out.push(`- ${line(r, replier)}`);
    } else {
      out.push('BÍ MẬT — nước đáp tốt nhất của bạn (chỉ để định hướng gợi ý, KHÔNG được nêu ra):');
      for (const r of b.replies.slice(0, 2)) out.push(`- ${line(r, replier)}`);
    }
  }
  out.push('Thế cờ sau nước đi:');
  out.push(features(b.featuresAfter));
  const hints = (b.conceptHints ?? []).filter((id) => CONCEPT_IDS.has(id));
  if (hints.length) out.push(`Khái niệm bộ phân tích gợi ý: ${hints.join(', ')}.`);
  out.push(`FEN sau nước đi: ${b.fenAfter}`);
  return out.join('\n');
}

function summary(s: GameSummaryInput): string {
  const out: string[] = [];
  out.push(`Bạn cầm ${colorVi(s.playerColor)}, đấu bot Elo ${s.botElo}. Kết quả: ${RESULT_VI[s.result] ?? s.result}.`);
  if (s.endReason) out.push(`Ván kết thúc do: ${s.endReason}.`);
  out.push(
    `Độ chính xác: ${Math.round(s.accuracy)}%. ` +
      (s.estimatedElo > 0
        ? `Elo ước lượng của ván này: ${Math.round(s.estimatedElo)} (ước lượng thô).`
        : 'Ván quá ngắn nên chưa ước lượng Elo; đừng nhắc tới Elo.'),
  );
  const c = s.counts ?? ({} as Record<Grade, number>);
  out.push(`Số nước theo loại: ${(Object.keys(GRADE_VI) as Grade[]).map((g) => `${GRADE_VI[g]} ${c[g] ?? 0}`).join(', ')}.`);
  if (s.keyMoments?.length) {
    out.push('Các thời điểm then chốt (nước sai nặng nhất):');
    for (const k of s.keyMoments.slice(0, 6)) {
      out.push(
        `- Nước ${k.moveNumber}: ${k.san} — ${GRADE_VI[k.grade] ?? k.grade}, mất ${Math.round(k.winDrop)} điểm % cơ hội thắng${k.bestSan ? `; tốt hơn là ${k.bestSan}` : ''}${k.concepts?.length ? `; khái niệm: ${k.concepts.join(', ')}` : ''}`,
      );
    }
  } else {
    out.push('Không có sai lầm đáng kể nào.');
  }
  out.push(`PGN: ${(s.pgn ?? '').replace(/\s+/g, ' ').slice(0, 2500)}`);
  return out.join('\n');
}

/** Whether the reply to this request ends with a `CONCEPTS:` line. */
export function wantsConcepts(req: CoachRequest): boolean {
  return req.type === 'move' || req.type === 'explain-more';
}

export function buildUserMessage(req: CoachRequest): string {
  switch (req.type) {
    case 'move':
      if (req.short) {
        return `[NHẬN XÉT NGẮN] Không dùng mẫu nào. Viết đúng 1–2 câu (tối đa 45 từ), không tiêu đề, không gạch đầu dòng: nói ý cốt lõi vì sao nước này ${req.brief.grade.grade === 'brilliant' ? 'hay' : 'sai'} và bài học rút ra. Người chơi đã thấy xếp loại, nước tốt hơn và biến chính, đừng lặp lại. Kết thúc bằng dòng "CONCEPTS:".\n${moveBrief(req.brief)}`;
      }
      return req.brief.kind === 'player-move'
        ? `[NƯỚC CỦA BẠN] Dùng mẫu "NƯỚC CỦA BẠN".\n${moveBrief(req.brief)}`
        : `[NƯỚC CỦA ĐỐI THỦ] Dùng mẫu "NƯỚC CỦA ĐỐI THỦ". Kết thúc bằng dòng "CONCEPTS:" để trống.\n${moveBrief(req.brief)}`;
    case 'explain-more':
      return `[GIẢI THÍCH THÊM] Dùng mẫu "GIẢI THÍCH THÊM" cho nước sau.\n${moveBrief(req.brief)}`;
    case 'hint':
      return [
        '[GỢI Ý] Dùng mẫu "GỢI Ý": một câu, không nêu nước đi, không nêu ô.',
        `Bạn cầm ${colorVi(req.playerColor)} và đang đến lượt.`,
        `BÍ MẬT — nước tốt nhất: ${line(req.best, 'bạn')}`,
        'Thế cờ hiện tại:',
        features(req.features),
        `FEN: ${req.fen}`,
      ].join('\n');
    case 'ask':
      return [
        '[CÂU HỎI] Dùng mẫu "CÂU HỎI".',
        `Bạn cầm ${colorVi(req.playerColor)}. Câu hỏi của người chơi: "${String(req.question).slice(0, 500)}"`,
        ...(Array.isArray(req.recent) && req.recent.length
          ? [
              'CÁC NƯỚC VỪA ĐI (cũ → mới):',
              ...req.recent.slice(-6).map((m) => {
                const who = m.byPlayer ? 'bạn' : 'đối thủ';
                const grade = m.grade && GRADE_VI[m.grade] ? `, xếp loại ${GRADE_VI[m.grade]}` : '';
                const facts = Array.isArray(m.facts) && m.facts.length ? `: ${m.facts.slice(0, 3).join('; ')}` : '';
                const best = m.best?.san ? ` | nước tốt hơn là ${m.best.san}${m.best.facts?.length ? ` (${m.best.facts.slice(0, 2).join('; ')})` : ''}` : '';
                return `- nước ${Number(m.moveNumber) || '?'} của ${who}: ${String(m.san).slice(0, 10)}${grade}${facts}${best}`;
              }),
            ]
          : []),
        `Các biến tốt nhất cho bên đang đi (${colorVi(req.features.sideToMove)}):`,
        ...(req.lines ?? []).slice(0, 4).map((l) => `- ${line(l, colorVi(req.features.sideToMove))}`),
        'Thế cờ hiện tại:',
        features(req.features),
        `FEN: ${req.fen}`,
      ].join('\n');
    case 'guide': {
      const cut = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
      return [
        `BÀI ĐANG ĐỌC: ${cut(req.lesson?.title, 200)}`,
        `Quy tắc: ${cut(req.lesson?.rule, 400)}`,
        `Vì sao: ${cut(req.lesson?.why, 1500)}`,
        req.selection ? `ĐOẠN NGƯỜI ĐỌC BÔI ĐEN (chưa hiểu): "${cut(req.selection, 600)}"` : 'Không có đoạn bôi đen (câu hỏi chung về bài).',
        `CÂU HỎI: ${cut(req.question, 500)}`,
      ].join('\n');
    }
    case 'assessment': {
      const a = req.assessment;
      const names: Record<string, string> = { accuracy: 'Độ chính xác', opening: 'Khai cuộc', tactics: 'Chiến thuật', conversion: 'Giữ thế thắng', resilience: 'Chống chịu', endgame: 'Tàn cuộc' };
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v)) : 'chưa đủ dữ liệu');
      const keys = Object.keys(names);
      return [
        `ĐÁNH GIÁ VÁN THI ĐẤU (đấu bot ${Number(a.botElo) || '?'} Elo, ${RESULT_VI[a.result] ?? 'chưa rõ kết quả'}):`,
        ...keys.map((k) => {
          const detail = String(a.detail?.[k as keyof typeof a.detail] ?? '').replace(/\s+/g, ' ').slice(0, 120);
          const prev = a.previous ? `, ván trước ${num(a.previous[k as keyof typeof a.previous])}` : '';
          const avg = a.average && a.averageOf ? `, trung bình ${a.averageOf} ván trước ${num(a.average[k as keyof typeof a.average])}` : '';
          return `- ${names[k]}: ${num(a.scores[k as keyof typeof a.scores])}${prev}${avg}${detail ? ` (${detail})` : ''}`;
        }),
        a.previous || a.average ? (a.differentBot ? 'Ghi chú: ván trước đấu bot khác level.' : 'Ván trước đấu bot cùng level.') : 'Đây là ván thi đấu đầu tiên có đánh giá.',
      ].join('\n');
    }
    case 'summary':
      return `[TỔNG KẾT VÁN] Dùng mẫu "TỔNG KẾT VÁN".\n${summary(req.summary)}`;
  }
}

/** Trims a reply and drops a dangling `**` some models leave at the end. */
export function tidy(raw: string): string {
  const text = raw.trim();
  return (text.match(/\*\*/g)?.length ?? 0) % 2 === 1 ? text.replace(/\s*\*\*\s*$/, '') : text;
}

/** Splits a finished reply into the visible text and the concept ids of its `CONCEPTS:` line. */
export function parseReply(raw: string): { text: string; concepts: string[] } {
  const m = raw.match(/\n?[ \t]*\**CONCEPTS\**[ \t]*:[^\n]*\s*$/i);
  if (!m || m.index === undefined) return { text: tidy(raw), concepts: [] };
  const ids = m[0]
    .slice(m[0].indexOf(':') + 1)
    .split(/[,\s]+/)
    .map((s) => s.replace(/[`*.]/g, '').trim())
    .filter((s) => CONCEPT_IDS.has(s));
  return { text: tidy(raw.slice(0, m.index)), concepts: [...new Set(ids)].slice(0, 2) };
}

/**
 * Turns the growing raw reply into the part that is safe to show: never the `CONCEPTS:` line,
 * nor a last line that may still become it, nor trailing whitespace.
 */
export function visiblePart(raw: string): string {
  const at = raw.search(/(^|\n)[ \t]*\**CONCEPTS/i);
  let text = at >= 0 ? raw.slice(0, at) : raw;
  if (at < 0) {
    const nl = text.lastIndexOf('\n');
    const tail = text.slice(nl + 1).replace(/[\s*]/g, '').toUpperCase();
    if (tail.length > 0 && 'CONCEPTS:'.startsWith(tail)) text = text.slice(0, nl + 1);
  }
  return text.replace(/\s+$/, '');
}

// The knowledge base: principles the coach ties a move to, and that the profile counts mistakes by.
import type { Color, Concept, MoveFacts, MoveGrade, PositionFeatures } from './types.ts';

export const CONCEPTS: Concept[] = [
  { id: 'development', name: 'Phát triển quân', phase: 'opening', principle: 'Trong khai cuộc, mỗi nước nên đưa thêm một quân mới ra trận. Bên có nhiều quân tham chiến hơn thường nắm quyền chủ động.' },
  { id: 'tempo', name: 'Nhịp (tempo)', phase: 'all', principle: 'Mỗi nước đi là một đơn vị thời gian. Nước đi buộc đối thủ phải đáp trả là được lợi nhịp; nước đi vô ích là tặng nhịp cho đối thủ.' },
  { id: 'center-control', name: 'Kiểm soát trung tâm', phase: 'all', principle: 'Quân đứng ở trung tâm với tới cả hai cánh. Chiếm hoặc khống chế d4, e4, d5, e5 giúp quân mình linh hoạt và bó chân quân đối thủ.' },
  { id: 'king-safety', name: 'An toàn của Vua', phase: 'all', principle: 'Vua hở là mục tiêu cho mọi đòn chiến thuật. Trước khi tấn công, hãy chắc rằng Vua mình không bị phản đòn.' },
  { id: 'castle-early', name: 'Nhập thành sớm', phase: 'opening', principle: 'Nhập thành vừa giấu Vua vừa nối hai Xe. Trì hoãn khi trung tâm sắp mở là tự chuốc nguy hiểm.' },
  { id: 'move-piece-twice', name: 'Đừng đi một quân hai lần trong khai cuộc', phase: 'opening', principle: 'Đi lại quân đã phát triển trong khi quân khác còn nằm nhà là mất nhịp, trừ khi có lý do cụ thể như thắng quân hoặc tránh mất quân.' },
  { id: 'early-queen', name: 'Đưa Hậu ra sớm', phase: 'opening', principle: 'Hậu ra sớm dễ bị quân nhẹ đuổi, và mỗi lần chạy là đối thủ phát triển thêm một quân miễn phí.' },
  { id: 'hanging-piece', name: 'Quân treo', phase: 'all', principle: 'Quân không được bảo vệ là quân dễ rơi. Trước mỗi nước, hãy kiểm tra quân nào của mình và của đối thủ đang không có ai giữ.' },
  { id: 'count-attackers-defenders', name: 'Đếm quân công và quân thủ', phase: 'all', principle: 'Trước khi ăn hoặc đặt quân vào một ô, đếm số quân tấn công và số quân bảo vệ ô đó, và tính giá trị từng quân tham gia đổi.' },
  { id: 'checks-captures-threats', name: 'Soát chiếu, ăn quân, đe doạ', phase: 'all', principle: 'Trước mỗi nước, rà hết các nước chiếu, ăn quân và đe doạ của cả hai bên. Đa số sai lầm lớn đến từ việc bỏ qua bước này.' },
  { id: 'fork', name: 'Đòn đôi', phase: 'all', principle: 'Một quân tấn công hai mục tiêu cùng lúc thì đối thủ chỉ cứu được một. Để ý những ô mà Mã, Hậu hay Tốt có thể nhảy vào bắt đôi.' },
  { id: 'pin', name: 'Ghim quân', phase: 'all', principle: 'Quân bị ghim không thể hoặc không nên di chuyển vì sẽ lộ quân giá trị hơn phía sau. Hãy dồn thêm lực vào quân bị ghim, và tránh để quân mình rơi vào thế ghim.' },
  { id: 'skewer', name: 'Đòn xiên', phase: 'all', principle: 'Tấn công quân giá trị cao để khi nó tránh đi thì ăn quân đứng sau cùng đường. Tránh xếp Vua, Hậu, Xe thẳng hàng trên đường mở.' },
  { id: 'discovered-attack', name: 'Tấn công mở', phase: 'all', principle: 'Di chuyển một quân để lộ đường tấn công của quân phía sau tạo ra hai mối đe doạ trong một nước; mạnh nhất khi quân vừa đi cũng kèm chiếu.' },
  { id: 'back-rank', name: 'Điểm yếu hàng cuối', phase: 'all', principle: 'Vua bị chính Tốt của mình chắn lối thoát có thể bị chiếu hết trên hàng cuối. Mở một ô thoát cho Vua khi có thời gian.' },
  { id: 'remove-defender', name: 'Loại quân bảo vệ', phase: 'all', principle: 'Nếu một mục tiêu chỉ được giữ bởi một quân, hãy ăn, đuổi hoặc dụ quân đó đi rồi mới thu hoạch mục tiêu.' },
  { id: 'overloaded-piece', name: 'Quân quá tải', phase: 'all', principle: 'Một quân phải gánh hai nhiệm vụ phòng thủ thì không làm tròn được cả hai. Tấn công vào một nhiệm vụ để nhiệm vụ kia sụp.' },
  { id: 'trade-when-ahead', name: 'Hơn quân thì đổi quân', phase: 'all', principle: 'Khi hơn chất, đổi bớt quân (không phải Tốt) làm lợi thế nặng ký hơn và giảm cơ hội phản công của đối thủ.' },
  { id: 'avoid-trade-when-behind', name: 'Đang tấn công hoặc kém quân thì tránh đổi', phase: 'all', principle: 'Đổi quân làm nguội đòn tấn công và đẩy ván cờ về tàn cuộc. Bên kém quân hoặc đang tấn công nên giữ quân trên bàn.' },
  { id: 'good-bad-bishop', name: 'Tượng tốt và Tượng xấu', phase: 'all', principle: 'Tượng bị chính Tốt của mình chắn trên cùng màu ô là Tượng xấu. Đặt Tốt khác màu với Tượng, hoặc đổi Tượng xấu đi.' },
  { id: 'bishop-pair', name: 'Cặp Tượng', phase: 'all', principle: 'Hai Tượng cùng nhau khống chế cả hai màu ô và rất mạnh trong thế cờ mở. Đừng đổi một Tượng lấy Mã khi không được gì.' },
  { id: 'knight-outpost', name: 'Tiền đồn cho Mã', phase: 'middlegame', principle: 'Mã đứng trên ô sâu trong đất đối phương, được Tốt bảo vệ và không bị Tốt đối thủ đuổi, là một quân rất mạnh.' },
  { id: 'rook-open-file', name: 'Xe trên cột mở', phase: 'all', principle: 'Xe cần đường thông thoáng. Đưa Xe vào cột không có Tốt để xâm nhập vào trận địa đối thủ.' },
  { id: 'rook-seventh-rank', name: 'Xe trên hàng bảy', phase: 'all', principle: 'Xe lên hàng áp chót tấn công các Tốt chưa đi và nhốt Vua đối thủ ở hàng cuối.' },
  { id: 'isolated-pawn', name: 'Tốt cô lập', phase: 'all', principle: 'Tốt không có Tốt bạn ở cột bên cạnh phải nhờ quân lớn bảo vệ, và ô ngay trước nó là chỗ đứng lý tưởng cho quân đối thủ.' },
  { id: 'doubled-pawns', name: 'Tốt chồng', phase: 'all', principle: 'Hai Tốt trên cùng một cột không bảo vệ được nhau và khó tiến. Chỉ chấp nhận khi đổi lại được cột mở hoặc quân hoạt động.' },
  { id: 'passed-pawn', name: 'Tốt thông', phase: 'all', principle: 'Tốt không còn Tốt đối thủ nào cản đường phong cấp là một tài sản lớn, càng về tàn cuộc càng nguy hiểm.' },
  { id: 'push-passed-pawn', name: 'Tốt thông phải tiến', phase: 'endgame', principle: 'Tốt thông buộc quân đối thủ phải đứng canh. Hỗ trợ và đẩy nó khi an toàn; ngược lại, hãy chặn Tốt thông của đối thủ càng sớm càng tốt.' },
  { id: 'pawn-chain', name: 'Chuỗi Tốt', phase: 'all', principle: 'Chuỗi Tốt chéo bảo vệ lẫn nhau, điểm yếu nằm ở gốc chuỗi. Tấn công chuỗi Tốt của đối thủ từ gốc.' },
  { id: 'pawn-majority', name: 'Đa số Tốt', phase: 'all', principle: 'Cánh nào mình nhiều Tốt hơn thì cánh đó có thể tạo ra Tốt thông. Đẩy đa số Tốt đúng lúc là một kế hoạch dài hạn.' },
  { id: 'weak-squares', name: 'Ô yếu', phase: 'all', principle: 'Ô không còn Tốt nào bảo vệ được là ô yếu vĩnh viễn. Nước Tốt không đi lùi được, nên cân nhắc ô nào bị bỏ lại phía sau.' },
  { id: 'pawn-moves-near-king', name: 'Đẩy Tốt trước mặt Vua', phase: 'all', principle: 'Mỗi nước đẩy Tốt chắn Vua để lại lỗ hổng mà quân đối thủ có thể chui vào. Chỉ đẩy khi có lý do rõ ràng.' },
  { id: 'space', name: 'Không gian', phase: 'middlegame', principle: 'Bên có nhiều không gian điều quân dễ hơn và nên tránh đổi quân; bên chật chội nên đổi bớt quân để dễ thở.' },
  { id: 'piece-activity', name: 'Độ hoạt động của quân', phase: 'all', principle: 'Một quân mạnh hay yếu tuỳ vào số ô nó khống chế. Tìm quân kém nhất của mình và đưa nó đến ô tốt hơn.' },
  { id: 'king-activity-endgame', name: 'Vua tham chiến ở tàn cuộc', phase: 'endgame', principle: 'Khi Hậu đã rời bàn, Vua là một quân tấn công mạnh. Đưa Vua ra trung tâm càng sớm càng tốt.' },
  { id: 'opposition', name: 'Thế đối Vua', phase: 'endgame', principle: 'Hai Vua đối mặt cách nhau một ô, bên phải đi là bên phải nhường đường. Giành thế đối Vua quyết định nhiều tàn cuộc Tốt.' },
  { id: 'prophylaxis', name: 'Hỏi: đối thủ muốn gì?', phase: 'all', principle: 'Trước khi theo đuổi kế hoạch của mình, hãy tìm hiểu nước vừa rồi của đối thủ đe doạ gì và họ định đi gì tiếp theo.' },
  { id: 'make-a-plan', name: 'Lập kế hoạch', phase: 'middlegame', principle: 'Khi không có chiến thuật, chọn một mục tiêu (điểm yếu, cột mở, cánh mạnh hơn) và dồn quân về đó thay vì đi từng nước rời rạc.' },
  { id: 'convert-advantage', name: 'Chuyển hoá lợi thế', phase: 'all', principle: 'Khi đang thắng thế, ưu tiên sự chắc chắn: dập phản công, đổi quân, giữ Vua an toàn. Không cần tìm nước đẹp.' },
  { id: 'defend-worse-position', name: 'Phòng thủ khi kém thế', phase: 'all', principle: 'Khi kém thế, đừng sụp đổ: giữ quân gắn kết, tạo khó khăn thực tế và chờ đối thủ mắc sai lầm.' },
];

const BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

export function conceptById(id: string): Concept | undefined {
  return BY_ID.get(id);
}

/** Deterministic concept hints for a move (at most 3). The coach may pick others from the list. */
export function suggestConcepts(
  move: MoveFacts,
  grade: MoveGrade,
  before: PositionFeatures,
  after: PositionFeatures,
  mover: Color,
): string[] {
  const out: string[] = [];
  const add = (id: string): void => {
    if (!out.includes(id)) out.push(id);
  };
  const mine = (f: PositionFeatures) => (mover === 'w' ? f.white : f.black);
  const theirs = (f: PositionFeatures) => (mover === 'w' ? f.black : f.white);
  const bad = grade.grade === 'inaccuracy' || grade.grade === 'mistake' || grade.grade === 'blunder';
  const myBefore = mine(before);
  const myAfter = mine(after);

  if (bad) {
    if (move.movedPieceHanging) add('count-attackers-defenders');
    if (myAfter.hanging.length > 0) add('hanging-piece');
    if (grade.grade === 'blunder' && !move.movedPieceHanging && myAfter.hanging.length === 0) add('checks-captures-threats');
    // Ignored loose enemy pieces that were there for the taking.
    if (theirs(before).hanging.length > 0 && !move.captured) add('checks-captures-threats');
    if (move.earlyQueen) add('early-queen');
    if (move.movesPieceTwiceInOpening) add('move-piece-twice');
    if (myAfter.pinned.length > myBefore.pinned.length) add('pin');
    if (myBefore.canCastle && !myAfter.canCastle && !move.isCastle) add('castle-early');
    if (myBefore.kingSquare === myAfter.kingSquare && myAfter.kingShield < myBefore.kingShield) add('pawn-moves-near-king');
    if (myAfter.kingAttackers > myBefore.kingAttackers && myAfter.kingAttackers >= 2) add('king-safety');
    if (myAfter.pawns.isolated.length > myBefore.pawns.isolated.length) add('isolated-pawn');
    if (myAfter.pawns.doubled.length > myBefore.pawns.doubled.length) add('doubled-pawns');
    if (myBefore.bishopPair && !myAfter.bishopPair) add('bishop-pair');
    if (before.phase === 'opening' && !move.developsPiece && !move.isCastle && myBefore.undevelopedMinors.length >= 2) add('development');
    if (before.phase === 'endgame' && move.piece !== 'k' && out.length === 0) add('king-activity-endgame');
    if (out.length === 0) add('prophylaxis');
  } else {
    if (move.isFork) add('fork');
    if (theirs(after).pinned.length > theirs(before).pinned.length) add('pin');
    if (move.isCastle) add('castle-early');
    if (move.developsPiece) add('development');
    if (myAfter.rooksOnOpenFiles.length > myBefore.rooksOnOpenFiles.length) add('rook-open-file');
    if (myAfter.pawns.passed.length > myBefore.pawns.passed.length) add('passed-pawn');
    if (move.piece === 'p' && myBefore.pawns.passed.includes(move.from)) add('push-passed-pawn');
    if (move.piece === 'k' && before.phase === 'endgame') add('king-activity-endgame');
    if (myAfter.centerControl - myBefore.centerControl >= 2) add('center-control');
    if (move.captured && theirs(before).hanging.includes(move.to)) add('hanging-piece');
  }
  return out.slice(0, 3);
}

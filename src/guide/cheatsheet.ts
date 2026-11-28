// "Tóm tắt một trang": the rules worth re-reading before a game. `lesson` is the lesson id to open.
export interface CheatRule {
  text: string;
  lesson?: string;
}

export const CHEATSHEET: { title: string; rules: CheatRule[] }[] = [
  {
    title: 'Mỗi nước đi',
    rules: [
      { text: 'Đối thủ vừa đi xong: hỏi "nước đó đe doạ gì?" trước khi nghĩ đến kế hoạch của mình.', lesson: 'opponent-threat' },
      { text: 'Quét theo thứ tự: chiếu, ăn quân, đe doạ — của cả hai bên.', lesson: 'cct-scan' },
      { text: 'Trước khi buông quân: sau nước này có quân nào của mình không được bảo vệ không?', lesson: 'blunder-check' },
      { text: 'Muốn ăn ở một ô: đếm quân công và quân thủ, ăn bằng quân rẻ nhất trước.', lesson: 'count-attackers' },
      { text: 'Không thấy gì để làm: cải thiện quân đang đứng tệ nhất.', lesson: 'strategy-piece-activity' },
    ],
  },
  {
    title: 'Khai cuộc',
    rules: [
      { text: 'Chiếm trung tâm bằng Tốt e hoặc d, rồi đưa Mã và Tượng ra.', lesson: 'opening-center' },
      { text: 'Mỗi quân đi một lần; chưa phát triển xong thì đừng đi lại quân cũ.', lesson: 'opening-development' },
      { text: 'Nhập thành trước nước 10; đừng đẩy Tốt trước mặt Vua khi không cần.', lesson: 'opening-king-safety' },
      { text: 'Đừng đưa Hậu ra sớm và đừng ham Tốt ở xa khi quân chưa ra.', lesson: 'opening-errors' },
      { text: 'Luôn canh ô f7/f2: đó là điểm yếu nhất lúc đầu ván.', lesson: 'opening-traps' },
    ],
  },
  {
    title: 'Chiến thuật',
    rules: [
      { text: 'Quân không được bảo vệ là mục tiêu: tìm quân treo của đối thủ, giấu quân treo của mình.', lesson: 'tactic-hanging-pieces' },
      { text: 'Hai mục tiêu cùng lúc thì chỉ cứu được một: tìm đòn đôi, nhất là của Mã.', lesson: 'tactic-fork' },
      { text: 'Quân đứng thẳng hàng với Vua hay Hậu: nghĩ đến ghim và xiên.', lesson: 'tactic-pin' },
      { text: 'Quân bảo vệ bị ăn, bị đuổi hay bị kéo đi thì thứ nó bảo vệ sẽ rơi.', lesson: 'tactic-remove-defender' },
      { text: 'Trước khi ăn lại, nhìn xem có nước chiếu hoặc đe doạ lớn hơn không.', lesson: 'tactic-zwischenzug' },
      { text: 'Vua sau hàng Tốt chưa có lỗ thoát: coi chừng chiếu hết hàng cuối.', lesson: 'tactic-back-rank' },
    ],
  },
  {
    title: 'Chiến lược',
    rules: [
      { text: 'Xe lên cột mở, rồi xuống hàng bảy.', lesson: 'strategy-rooks' },
      { text: 'Mã cần tiền đồn; Tượng cần đường chéo mở và Tốt nhà đứng khác màu ô.', lesson: 'strategy-knight-outposts' },
      { text: 'Tấn công Tốt yếu (cô lập, chồng, lạc hậu) bằng cách chặn nó rồi dồn quân vào.', lesson: 'strategy-pawn-weaknesses' },
      { text: 'Hơn quân thì đổi quân, giữ Tốt; kém quân thì giữ quân, tạo rắc rối.', lesson: 'strategy-when-to-trade' },
      { text: 'Một kế hoạch tồi vẫn hơn không có kế hoạch: chọn mục tiêu rồi đưa quân tới.', lesson: 'strategy-make-a-plan' },
    ],
  },
  {
    title: 'Tàn cuộc',
    rules: [
      { text: 'Hết Hậu thì Vua ra giữa bàn: Vua là quân tấn công.', lesson: 'endgame-king-activity' },
      { text: 'Tốt thông phải tiến; Xe đứng sau Tốt thông.', lesson: 'endgame-rook-endgames' },
      { text: 'Vua đi trước Tốt và giành thế đối Vua.', lesson: 'endgame-opposition' },
      { text: 'Đang thắng lớn: luôn chừa cho Vua đối thủ một nước đi để khỏi hoà do hết nước.', lesson: 'endgame-basic-mates' },
    ],
  },
  {
    title: 'Tâm lý',
    rules: [
      { text: 'Vừa đi sai: hít một hơi, ván chưa hết — đối thủ cùng trình cũng sẽ sai.', lesson: 'time-and-tilt' },
      { text: 'Thế cờ căng (có chiếu, có ăn quân) thì nghĩ lâu; thế yên thì đi nhanh.', lesson: 'move-routine' },
      { text: 'Xong ván: tìm ba bước ngoặt và ghi lại lý do sai, không phải nước sai.', lesson: 'game-review' },
    ],
  },
];

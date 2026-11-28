import type { GuidePart } from '../types.ts';

const part: GuidePart = {
  id: 'mindset',
  title: 'Tâm lý và cách luyện',
  intro: 'Cách chơi khi hơn và khi kém quân, quản lý thời gian và tâm lý, cách xem lại ván của mình và lộ trình luyện theo trình độ.',
  lessons: [
    {
      id: 'playing-ahead',
      title: 'Khi đang hơn quân',
      rule: 'Đang hơn thì đổi quân (không đổi Tốt), giữ thế cờ đơn giản, dập phản công trước khi đi tiếp, và luôn để đối thủ còn nước đi.',
      why: 'Cùng hơn 3 điểm, hơn 3 trên 40 điểm là ít, hơn 3 trên 10 điểm là gần như thắng. **Mỗi lần đổi quân làm lợi thế nặng thêm** và cho đối thủ ít vật liệu để phản công.\n\n- Đổi **quân**, giữ **Tốt**: Tốt là thứ phong cấp ở tàn cuộc.\n- Đổi trước quân hoạt động nhất của đối thủ, đặc biệt là Hậu.\n- Không ăn Tốt xa bằng Hậu nếu nó mở đường phản công.\n- Cho Vua một ô thoát trước khi tấn công tiếp.\n- Chọn nước **chắc nhất**, đừng tìm nước đẹp.\n\nKhi hơn rất nhiều, nhớ kiểm tra: đối thủ còn nước đi hợp lệ không? Hoà do hết nước đi là cách duy nhất để vừa thắng vừa hoà.',
      examples: [
        {
          title: 'Hơn một Mã: mời đổi Hậu',
          fen: 'r2q1rk1/ppp2ppp/8/8/8/5N2/PPP2PPP/R2Q1RK1 w - - 0 1',
          note: 'Trắng hơn một Mã. Hai Hậu đối mặt trên cột d, Hậu đen được hai Xe bảo vệ.',
          draw: ['d1d8', 'd8:yellow'],
          moves: [
            { san: 'Qxd8', note: 'Đổi Hậu: ít quân hơn, đối thủ hết đòn tấn công vào Vua.' },
            { san: 'Rfxd8', note: 'Đen buộc phải ăn lại. Trắng vẫn hơn một Mã, bàn cờ thưa hơn.' },
          ],
          claim: { side: 'w', pawns: 2.5 },
        },
        {
          title: 'Đổi Xe khi hơn quân',
          fen: '4rk2/5ppp/8/8/8/5N2/5PPP/4R1K1 w - - 0 1',
          note: 'Trắng hơn một Mã. Hai Xe đối mặt trên cột e. Đổi Xe thì Trắng còn Mã cộng Tốt đấu với Tốt.',
          draw: ['e1e8'],
          moves: [
            { san: 'Rxe8+', note: 'Đổi Xe: đối thủ mất hết quân đủ để chống.' },
            { san: 'Kxe8', note: 'Trắng còn Mã cộng Tốt đấu với Tốt: thắng rõ.' },
          ],
          claim: { side: 'w', pawns: 3 },
        },
      ],
      mistakes: [
        'Đổi Tốt mà giữ quân, làm mất thứ cần để phong cấp ở tàn cuộc.',
        'Tham ăn thêm Tốt bằng Hậu trong khi Vua mình hở.',
        'Dồn quân quá sát khiến Vua đối thủ hết nước đi và hoà do hết nước đi.',
      ],
      ask: ['Nước đổi nào làm đối thủ yếu đi nhất?', 'Đối thủ còn phản công gì? Tôi dập nó chưa?', 'Sau nước này, đối thủ còn ít nhất một nước đi hợp lệ không?'],
      quiz: [
        {
          fen: '2r2k2/8/8/8/8/6q1/5R2/7K b - - 0 1',
          prompt: 'Đen hơn Hậu và Xe, Trắng vừa chiếu Rf2+. Đừng ăn Xe: tìm nước thắng.',
          answers: ['Ke7', 'Kg7', 'Ke8'],
          hint: 'Qxf2 làm Vua trắng h1 hết nước đi. Chạy Vua khỏi cột f (Kg8 thì Xe chiếu liên tục, cũng chỉ hoà).',
          explain: 'Qxf2 là hoà do hết nước đi vì Vua trắng không còn ô và không còn quân. Chạy Vua mới tiếp tục thắng.',
          draw: ['g3f2:red', 'f8e7'],
        },
      ],
      concepts: ['trade-when-ahead', 'convert-advantage'],
    },
    {
      id: 'playing-behind',
      title: 'Khi đang kém quân',
      rule: 'Kém quân thì tránh đổi, giữ quân trên bàn, tạo đe doạ và phức tạp, và luôn tìm chiếu vĩnh viễn hoặc thế hết nước đi.',
      why: 'Đổi quân làm lợi thế của đối thủ nặng thêm. Kém quân cần **ván phức tạp**: nhiều quân, nhiều đường, nhiều cơ hội cho đối thủ sai.\n\n- Từ chối đổi Hậu và Xe nếu có thể. Giữ quân trên bàn.\n- Tạo **đe doạ liên tục**, nhất là vào Vua đối thủ.\n- Tìm **chiếu vĩnh viễn**: một Hậu chiếu mãi cũng cứu được ván.\n- Tìm **thế hết nước đi**: nếu đối thủ ăn vội, ván hoà.\n- Giữ quân gắn kết, không đi sai thêm. Chờ sai lầm của đối thủ.\n\nĐừng liều sắp thua: **phòng thủ chắc** thường tốt hơn hy vọng.',
      examples: [
        {
          title: 'Kém hai Xe nhưng chiếu vĩnh viễn',
          fen: '6k1/6p1/8/7Q/8/rr6/6PP/6K1 w - - 0 1',
          note: 'Đen hơn hai Xe. Nhưng Vua đen g8 gần như không có chỗ trốn. Hậu trắng chiếu liên tục.',
          draw: ['h5e8', 'e8g8:red'],
          moves: [
            { san: 'Qe8+', note: 'Chiếu trên hàng 8.' },
            { san: 'Kh7', note: 'Vua chỉ còn h7.' },
            { san: 'Qh5+', note: 'Chiếu tiếp.' },
            { san: 'Kg8', note: 'Vua chỉ còn g8.' },
            { san: 'Qe8+', note: 'Quay lại thế đầu tiên.' },
            { san: 'Kh7' },
            { san: 'Qh5+' },
            { san: 'Kg8', note: 'Thế cờ lặp lần thứ ba: hoà.' },
          ],
          claim: { side: 'w', pawns: -0.3 },
        },
        {
          title: 'Bẫy hết nước đi',
          fen: '2r2k2/8/8/8/8/6q1/R7/7K w - - 0 1',
          note: 'Trắng kém một Hậu. Vua trắng góc h1 đã bị Hậu g3 khoá hết ô. Nếu Hậu đen phải ăn Xe, thì sao?',
          draw: ['a2f2', 'g3h1:red'],
          moves: [
            { san: 'Rf2+', note: 'Hy sinh Xe và chiếu Vua.' },
            { san: 'Qxf2', note: 'Ăn Xe nghe hợp lý nhưng Vua h1 hết nước đi: hoà. Đen thắng nếu chạy Vua. Đây là cạm bẫy khi đối thủ tham.' },
          ],
        },
      ],
      mistakes: [
        'Đồng ý đổi Hậu hoặc Xe khi đang kém quân.',
        'Bỏ cuộc về tâm lý, đi nhanh và liều vì "dù sao cũng thua".',
        'Không nhìn các nước chiếu liên tục cho mình khi Vua đối thủ hở.',
      ],
      ask: ['Mình có từ chối đổi quân được không?', 'Mình có chiếu liên tục hoặc dựng thế hết nước đi được không?', 'Nước nào làm ván phức tạp mà không mất thêm quân?'],
      concepts: ['avoid-trade-when-behind', 'defend-worse-position'],
    },
    {
      id: 'time-and-tilt',
      title: 'Đồng hồ và tâm trạng',
      rule: 'Đi chậm ở thế then chốt (có chiếu, ăn, đòn đôi, hoặc nước hiển nhiên quá dễ), và sau một sai lầm thì hít thở: ván chưa hết.',
      why: 'Phần lớn quân bị mất ở trình này đến từ **nước đi quá nhanh**, không phải nước nghĩ lâu.\n\n- Nước quá dễ ("ăn Tốt miễn phí", "đòn đẹp") là lúc dừng lại. Hãy chạy lại bốn bước.\n- Dành thời gian ở **trung cuộc**, không phải khai cuộc. Thuộc lòng vài nước đầu và đi nhanh.\n- Cạn giờ thì đi nhanh các nước hiển nhiên, để dành giờ cho thế then chốt.\n\n**Sau sai lầm** đừng "gỡ" ngay bằng nước liều. Hít sâu, nhìn lại: đối thủ đe doạ gì, còn nước nào cứu vãn? Đối thủ cũng sai. Mất quân chưa mất ván.',
      examples: [
        {
          title: 'Nước ăn Tốt "tự nhiên" nhưng sai',
          fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
          note: 'Trắng vừa đưa Mã lên g5. Nxe4 ăn một Tốt miễn phí, rất tự nhiên với đa số người chơi. Dừng lại và soát nước chiếu của Trắng.',
          draw: ['f6e4', 'c4f7:red', 'g5f7:red'],
          moves: [
            { san: 'Nxe4', note: 'Ăn Tốt e4 ngay.' },
            { san: 'Bxf7+', note: 'Chiếu: f7 chỉ có Vua giữ.', draw: ['f7e8:red'] },
            { san: 'Ke7', note: 'Vua đen phải ra giữa bàn.' },
            { san: 'd4', note: 'Trắng nắm thế chủ động và Vua đen bị hở. Đen lẽ ra phải chơi d5.' },
          ],
          claim: { side: 'w', pawns: 1.5 },
        },
      ],
      mistakes: [
        'Đi nhanh ở đúng thế cờ có chiếu hoặc ăn quân.',
        'Sau một sai lầm, đi liều để "gỡ lại ngay".',
        'Dành quá nhiều giờ cho khai cuộc rồi cạn giờ ở trung cuộc.',
      ],
      ask: ['Nước này có quá dễ không? Có đòn nào mà họ muốn tôi đi nước này không?', 'Tôi còn bao nhiêu giờ, thế này có đáng dành thêm không?', 'Vừa mất quân: bây giờ đối thủ đe doạ gì, mình có nước nào cứu vãn?'],
      concepts: ['checks-captures-threats'],
    },
    {
      id: 'game-review',
      title: 'Cách xem lại ván của mình',
      rule: 'Sau mỗi ván, tìm ba bước ngoặt, gọi tên LÝ DO của từng sai lầm (không chỉ nước đúng) và ghi vào danh sách lỗi cá nhân.',
      why: 'Xem lại ván là chỗ học nhanh nhất, nhưng chỉ khi bạn **hiểu vì sao sai**.\n\n1. **Tự xem trước, rồi mới hỏi máy.** Tìm ba bước ngoặt: nơi thế cờ đổi hướng.\n2. **Gọi tên lý do**, không chỉ nước đúng. "Mình bỏ qua đe doạ vào f7" hữu ích hơn "nên chơi d5".\n3. **Ghi danh sách lỗi cá nhân**: mỗi lỗi một dòng (treo quân, bỏ qua chiếu, đổi sai khi kém...). Sau 10 ván, các lỗi lặp lại sẽ hiện ra.\n4. Chọn **một** lỗi để sửa trong tuần tới.\n\nTrong app, dùng **Xem lại ván** để duyệt từng nước và **Luyện lại sai lầm** để chơi lại những thế cờ bạn đã sai.',
      examples: [
        {
          title: 'Gọi tên lý do của một bước ngoặt',
          fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6',
          note: 'Đen vừa chơi 5...Nxd5 để ăn Tốt. Lý do sai không phải "nước yếu" mà là "không soát đe doạ vào f7": Mã g5 và Tượng c4 cùng nhắm vào đó. Ghi vào danh sách: "bỏ qua đe doạ của đối thủ".',
          draw: ['g5f7', 'c4f7', 'f7:red'],
          moves: [
            { san: 'Nxf7', note: 'Mã hy sinh để kéo Vua ra.' },
            { san: 'Kxf7', note: 'Vua bắt buộc ăn.' },
            { san: 'Qf3+', note: 'Chiếu Vua và nhắm vào Mã d5.' },
            { san: 'Ke6', note: 'Vua đen bị kéo ra giữa bàn.' },
            { san: 'Nc3', note: 'Trắng có thế tấn công rõ ràng.' },
          ],
          claim: { side: 'w', pawns: 0.7 },
        },
      ],
      mistakes: [
        'Bật máy ngay từ nước đầu và chỉ chép nước đúng, không tự tìm bước ngoặt.',
        'Ghi "đi sai nước" thay vì ghi lý do cụ thể, nên không sửa được thói quen.',
        'Xem lại ván thắng mà bỏ qua ván thua.',
      ],
      ask: ['Ba bước ngoặt của ván này ở đâu?', 'Lý do của sai lầm này là gì, và nó có trong danh sách lỗi của mình chưa?', 'Lỗi nào lặp lại nhiều nhất trong 10 ván gần nhất?'],
    },
    {
      id: 'training-roadmap',
      title: 'Lộ trình luyện theo trình độ',
      rule: 'Luyện đúng thứ bạn đang thiếu: 800–1100 không treo quân, 1100–1400 mẫu chiến thuật và nguyên tắc khai cuộc, 1400–1700 kế hoạch, cấu trúc Tốt và tàn cuộc Xe.',
      why: '- **800–1100:** ngừng treo quân (soát lỗi mỗi nước), chiến thuật cơ bản (đòn đôi, ghim, đòn xiên), chiếu hết cơ bản (hàng cuối, Hậu + Vua, Xe + Vua).\n- **1100–1400:** nhận diện mẫu chiến thuật nhanh hơn, nguyên tắc khai cuộc (trung tâm, phát triển, nhập thành), tàn cuộc đơn giản (Tốt thông, thế đối Vua).\n- **1400–1700:** kế hoạch trung cuộc, cấu trúc Tốt, tàn cuộc Xe.\n\n**Một tuần mẫu:** khoảng một nửa thời gian cho chiến thuật (20–30 phút mỗi ngày), một phần ba cho chơi ván dài (3–4 ván 15+10 hoặc dài hơn), phần còn lại cho xem lại ván. Ván nhanh (blitz) chỉ nên làm giải trí.',
      examples: [
        {
          title: 'Bài mẫu hằng ngày cho 800–1100: chiếu hết 1 nước',
          fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
          note: 'Mỗi ngày làm vài bài chiếu hết 1 và 2 nước, rồi chiến thuật 3–4 nước. Ở bài này, Vua đen bị chính ba Tốt chắn: tìm nước chiếu hết hàng cuối.',
          draw: ['e1e8', 'g8:red'],
          moves: [{ san: 'Re8#', note: 'Hàng cuối: ba Tốt f7, g7, h7 chặn đường thoát của Vua.' }],
          claim: { side: 'w', pawns: 100 },
        },
      ],
      mistakes: [
        'Chỉ chơi ván nhanh mà không xem lại, nên không học được gì từ ván thua.',
        'Học khai cuộc thuộc lòng nhiều nước trong khi vẫn treo quân ở nước thứ 15.',
        'Làm quá nhiều bài chiến thuật mà không dừng lại để hiểu bài sai.',
      ],
      ask: ['Lỗi nào gây thua nhiều ván nhất của mình?', 'Tuần này mình đã làm chiến thuật, chơi ván dài và xem lại ván chưa?'],
      concepts: ['make-a-plan'],
    },
  ],
};

export default part;

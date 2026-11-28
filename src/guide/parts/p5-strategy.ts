import type { GuidePart } from '../types.ts';

const part: GuidePart = {
  id: 'strategy',
  title: 'Chiến lược',
  intro: 'Chín nguyên tắc để biết đi gì khi không có chiến thuật: quân hoạt động, Xe, Mã, Tượng, cấu trúc Tốt, đổi quân và lập kế hoạch.',
  lessons: [
    // ------------------------------------------------------------------ 1
    {
      id: 'strategy-piece-activity',
      title: 'Quân hoạt động: cải thiện quân kém nhất',
      rule: 'Khi không có chiến thuật, tìm quân kém nhất của bạn và đưa nó đến ô tốt hơn.',
      why: 'Giá trị quân (Mã 3, Tượng 3, Xe 5) chỉ đúng khi quân **hoạt động**. Mã giữa bàn khống chế 8 ô, ở rìa chỉ 4 ô. Xe nằm sau Tốt của mình gần như vô dụng.\n\nMột quân hoạt động đáng giá hơn con số trong sách. Một quân bị nhốt nghĩa là bạn đang chơi thiếu quân.\n\nMỗi lượt không có chiến thuật, nhìn cả 16 quân và hỏi: **quân nào kém nhất?** (ít ô nhất, bị Tốt mình chặn, đứng ở rìa). Bỏ 2-3 nước đưa nó ra thường có lợi hơn đẩy thêm một Tốt.',
      examples: [
        {
          title: 'Mã d2 bị chôn: đường về g3',
          fen: 'r2qr1k1/1bpnbppp/p2p1n2/1p2p3/3PP3/2P2N1P/PPBN1PP1/R1BQR1K1 w - - 5 13',
          note: 'Thế Ruy Lopez kín. Mã d2 chặn Tượng c1 và khống chế rất ít ô: đó là quân kém nhất của Trắng. Kế hoạch kinh điển: Nd2-f1-g3.',
          draw: ['d2:red', 'c1:yellow', 'd2f1', 'f1g3'],
          moves: [
            { san: 'Nf1', note: 'Mã rời d2: Tượng c1 có đường, Mã chuẩn bị đi tiếp.', draw: ['f1g3'] },
            { san: 'Bf8', note: 'Đen cũng củng cố quân của mình.' },
            { san: 'Ng3', note: 'Mã đã tới g3, nhìn f5 và h5. Quân kém nhất đã thành quân tham chiến.', draw: ['g3f5', 'g3h5'] },
          ],
          claim: { side: 'w', pawns: 0.2 },
        },
        {
          title: 'Mã giữa bàn và Mã ở rìa',
          fen: '2rr2k1/pp3ppp/n3pn2/8/3N4/2N1P3/PP3PPP/2RR2K1 w - - 0 1',
          note: 'Mã d4 của Trắng đứng giữa bàn. Mã a6 của Đen ở rìa: nó chỉ có b8, c7, b4, c5.',
          draw: ['d4:green', 'a6:red', 'a6c5:red', 'a6b4:red'],
          moves: [
            { san: 'Ndb5', note: 'Quân hoạt động tạo đe doạ ngay: Nxa7 sắp tới, và Mã a6 không bảo vệ được Tốt a7.', draw: ['b5a7:red', 'b5c7:yellow'] },
          ],
          claim: { side: 'w', pawns: 0.4 },
        },
      ],
      mistakes: [
        'Đẩy thêm Tốt cánh trong khi còn một Mã đứng ở rìa hoặc một Xe chưa có cột.',
        'Nghĩ "quân đã phát triển rồi" trong khi quân đó chỉ có vài ô để đi.',
        'Chỉ đếm vật chất mà không đếm quân nào đang bị nhốt.',
      ],
      ask: [
        'Quân nào của tôi khống chế ít ô nhất?',
        'Ô nào tốt hơn cho nó, và mất mấy nước để tới đó?',
        'Quân nào của đối thủ đang bị nhốt, và tôi có nên giữ nó bị nhốt?',
      ],
      quiz: [
        {
          fen: 'r2qr1k1/1bpnbppp/p2p1n2/1p2p3/3PP3/2P2N1P/PPBN1PP1/R1BQR1K1 w - - 5 13',
          orientation: 'w',
          prompt: 'Trắng đi. Quân nào kém nhất, và nước nào bắt đầu cải thiện nó?',
          answers: ['Nf1'],
          hint: 'Quân nào đang chặn Tượng c1? Nó đi tới g3 hoặc e3 qua ô nào?',
          explain: 'Mã d2 là quân kém nhất. Nf1 mở đường cho Tượng c1 và đưa Mã tới g3 hoặc e3, nơi nó khống chế nhiều ô hơn.',
          draw: ['d2f1', 'f1g3'],
          engineCheck: false,
        },
      ],
      concepts: ['piece-activity'],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'strategy-rooks',
      title: 'Xe: cột mở, nhân đôi, hàng bảy',
      rule: 'Chiếm cột mở trước, nhân đôi Xe trên cột đó, rồi nhảy lên hàng bảy.',
      why: 'Xe mạnh khi có đường dài. Cột không còn Tốt nào là xa lộ để Xe xâm nhập.\n\n**Ba bước**:\n- **Chiếm** cột mở trước khi đối thủ chiếm.\n- **Nhân đôi**: hai Xe chồng nhau trên cột, Xe sau đỡ lưng Xe trước.\n- **Xâm nhập** hàng bảy (hàng hai của đối thủ). Ở đó Xe đánh các Tốt chưa đi và nhốt Vua ở hàng cuối.\n\nTốt hàng bảy thường không có quân nào giữ, nên Xe lên đó hay ăn được Tốt. Đừng vội đổi Xe khi bạn giữ cột: bên giữ cột mới có lợi.',
      examples: [
        {
          title: 'Chiếm cột c rồi lên hàng bảy',
          fen: '5rk1/pp3ppp/4p3/8/8/4P1P1/PP3P1P/2R3K1 w - - 0 1',
          note: 'Cột c không còn Tốt nào, và Đen không có Xe nào trên đó. Xe c1 chiếm cột và nhìn vào c7.',
          draw: ['c1c7', 'c7:yellow', 'c8:yellow'],
          moves: [
            { san: 'Rc7', note: 'Xe lên hàng bảy: tấn công b7 và f7 cùng lúc.', draw: ['c7b7:red', 'c7f7:red'] },
            { san: 'Rb8', note: 'Đen bị buộc thụ động bảo vệ Tốt b7.' },
            { san: 'b4', note: 'Trắng thêm quân vào trận mà không sợ gì: Xe hàng bảy đã bó tay Đen.', draw: ['b4b5:green'] },
          ],
          claim: { side: 'w', pawns: 0.3 },
        },
        {
          title: 'Xe hàng bảy ăn Tốt chưa đi',
          fen: '4r1k1/ppR2ppp/4p3/8/8/4P1P1/PP3P1P/6K1 w - - 0 1',
          note: 'Xe c7 tấn công b7 và f7. Tốt b7 không có ai bảo vệ: Xe Đen lạc ở e8.',
          draw: ['c7b7:red', 'c7f7:red', 'e8:yellow'],
          moves: [
            { san: 'Rxb7', note: 'Ăn Tốt, Xe vẫn ở hàng bảy.', draw: ['b7a7:red', 'b7f7:red'] },
            { san: 'Ra8', note: 'Đen phải giữ Tốt a7 bằng Xe.' },
            { san: 'b4', note: 'Trắng có thêm Tốt, Xe vẫn đè hàng bảy.' },
          ],
          claim: { side: 'w', pawns: 2 },
        },
        {
          title: 'Nhân đôi Xe trên cột c',
          fen: 'r4rk1/pp3ppp/4p3/8/8/4P1P1/PPR2P1P/2R3K1 w - - 0 1',
          note: 'Hai Xe chồng nhau trên cột c. Xe c2 đi trước, Xe c1 đỡ lưng. Nếu Đen đổi Xe thì Xe còn lại vẫn giữ cột.',
          draw: ['c2c7', 'c1c2:blue', 'c7:yellow'],
        },
      ],
      mistakes: [
        'Để Xe nằm ở góc a1/h1 chờ "mở cột" thay vì tự đặt nó lên cột bán mở.',
        'Đổi Xe duy nhất của mình trên cột mở, nhường cột cho đối thủ.',
        'Lên hàng bảy khi Xe sẽ bị Tốt đuổi (...b6) hoặc bị bẫy.',
        'Quên Vua của mình: Xe vào sâu nhưng hàng cuối của bạn thì hở.',
      ],
      ask: [
        'Cột nào không có Tốt? Xe của tôi hay của đối thủ tới đó trước?',
        'Tôi có thể nhân đôi Xe không?',
        'Ô nào ở hàng bảy Xe tôi nhảy vào được, và ở đó nó ăn được gì?',
      ],
      quiz: [
        {
          fen: '3r2k1/ppR2ppp/4p3/8/8/4P1P1/PP3P1P/6K1 w - - 0 1',
          orientation: 'w',
          prompt: 'Trắng đi. Xe đã ở hàng bảy. Tìm nước thắng Tốt.',
          answers: ['Rxb7'],
          hint: 'Tốt nào ở hàng bảy không có quân bảo vệ?',
          explain: 'Tốt b7 không ai giữ: Xe ăn nó và vẫn ở hàng bảy, tiếp tục đe doạ a7.',
          draw: ['c7b7:red'],
        },
      ],
      concepts: ['rook-open-file', 'rook-seventh-rank'],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'strategy-knight-outposts',
      title: 'Mã tiền đồn và ô yếu',
      rule: 'Đặt Mã trên ô mà Tốt bạn bảo vệ và không Tốt đối thủ nào còn đuổi được.',
      why: '**Tiền đồn** là ô sâu trong nửa bàn đối thủ (hàng 5-6 với Trắng), có Tốt bạn giữ, và đối thủ không còn Tốt ở cột bên cạnh để tiến lên đuổi.\n\nMã ở đó khống chế nhiều ô và rất khó gạt: đối thủ chỉ còn cách đổi quân.\n\n**Ô yếu** sinh ra vì Tốt không đi lùi. Khi đối thủ đẩy hoặc đổi Tốt c và e, ô d5 mãi mãi không còn Tốt nào giữ. Mỗi lần đối thủ đẩy Tốt, hỏi: ô nào vừa mất người bảo vệ?',
      examples: [
        {
          title: 'Mã d5: tiền đồn thật',
          fen: 'r2r2k1/pp3ppp/2n5/2pN4/4P3/8/PP3PPP/R2R2K1 w - - 0 1',
          note: 'Mã d5 được Tốt e4 giữ. Đen không còn Tốt c hay e để đuổi nó: Tốt c5 đã đi quá rồi. Không Tốt Đen nào còn tiến tới c6 hoặc e6 để đuổi Mã.',
          draw: ['d5:green', 'e4d5:blue', 'd5e7', 'd5b6', 'd5c7', 'd5f6', 'e6:red'],
        },
        {
          title: 'Cùng ô d5 nhưng chưa phải tiền đồn',
          fen: 'r2r2k1/pp2ppp1/2n4p/3N4/4P3/8/PP3PPP/R2R2K1 w - - 0 1',
          note: 'Mã vẫn ở d5, nhưng Đen còn Tốt e7: ...e6 đuổi Mã ngay. Trước khi nhảy vào, luôn kiểm tra còn Tốt đối thủ nào đuổi được không.',
          draw: ['d5:yellow', 'e7e6:red'],
        },
      ],
      mistakes: [
        'Đưa Mã vào ô sâu khi Tốt đối thủ còn đuổi được, mất thời gian chạy lại.',
        'Quên rằng đổi Mã tiền đồn bằng Mã hoặc Tượng cùng màu vẫn là cách đối thủ gỡ thế.',
        'Đẩy Tốt c hoặc e của mình mà không để ý ô d5 hoặc d4 vừa thành ô yếu.',
      ],
      ask: [
        'Ô nào trong đất đối thủ không còn Tốt nào bảo vệ?',
        'Tốt nào của đối thủ còn đuổi được Mã tôi ở ô đó?',
        'Ô nào trong đất mình vừa thành ô yếu sau nước Tốt vừa rồi?',
      ],
      quiz: [
        {
          fen: 'r2r2k1/pp2bppp/2n5/2p5/4P3/2N5/PP2BPPP/R2R2K1 w - - 0 1',
          orientation: 'w',
          prompt: 'Trắng đi. Đen không còn Tốt c hay e, Tượng e7 là Tượng ô tối. Mã c3 nên đi đâu?',
          answers: ['Nd5'],
          hint: 'Ô nào được Tốt e4 giữ và Tốt Đen không đuổi được?',
          explain: 'Nd5 là tiền đồn: Tốt e4 giữ, Đen không có Tốt c hay e, và Tượng ô tối e7 không đổi được nó. Đen chỉ còn ...Ne7 để đổi.',
          draw: ['c3d5', 'e4d5:blue'],
          engineCheck: false,
        },
      ],
      concepts: ['knight-outpost', 'weak-squares'],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'strategy-bishops',
      title: 'Tượng tốt, Tượng xấu và cặp Tượng',
      rule: 'Đặt Tốt khác màu với Tượng của mình, đổi Tượng xấu đi, và giữ cặp Tượng khi thế cờ mở.',
      why: '**Tượng xấu**: Tốt của bạn đứng cùng màu ô với Tượng và chặn nó. **Tượng tốt**: Tốt đứng màu ô kia, Tượng thoáng đường. Sửa Tượng xấu bằng cách đưa nó ra ngoài chuỗi Tốt (ví dụ ...b6 rồi ...Ba6) hoặc đổi nó đi.\n\n**Cặp Tượng** khống chế cả hai màu ô, mạnh nhất khi Tốt bị đổi bớt và thế cờ mở.\n\n**Tượng hay Mã?** Thế cờ mở, Tốt cả hai cánh: Tượng tốt hơn. Thế cờ kín, Tốt khoá nhau: Mã tốt hơn vì nhảy qua Tốt và có tiền đồn. Đừng đổi Tượng lấy Mã khi chẳng được gì.',
      examples: [
        {
          title: 'Tượng c8 xấu, Tượng d3 tốt',
          fen: 'r1b3k1/1p3ppp/4pn2/p2p4/3P4/2PB1N2/PP3PPP/5RK1 b - - 0 1',
          note: 'Tốt Đen b7, d5, e6 đều trên ô sáng, cùng màu với Tượng c8: nó bị nhốt sau chuỗi Tốt. Tượng d3 của Trắng thoáng: Tốt c3, d4 nằm ô tối, nhìn thẳng tới h7.',
          draw: ['c8:red', 'b7:red', 'd5:red', 'e6:red', 'd3:green', 'd3h7:green'],
          moves: [
            { san: 'b6', note: 'Đen đẩy Tốt sang ô tối và mở đường cho Tượng ra ngoài chuỗi Tốt.', draw: ['c8a6:green'] },
            { san: 'Re1', note: 'Trắng bình thường.' },
            { san: 'Ba6', note: 'Tượng xấu ra ngoài chuỗi Tốt và đổi Tượng tốt của Trắng.', draw: ['a6d3:red'] },
            { san: 'Bxa6', note: 'Trắng đổi nhưng Xe Đen thu hồi: Tượng xấu đã đổi được lấy Tượng tốt.' },
            { san: 'Rxa6' },
          ],
        },
        {
          title: 'Cặp Tượng trong thế mở',
          fen: 'r4rk1/pp1b1ppp/5n2/8/2B2B2/8/PP3PPP/R4RK1 w - - 0 1',
          note: 'Không còn Tốt giữa bàn: hai Tượng Trắng quét cả hai màu ô và cả hai cánh. Đen chỉ có Tượng và Mã.',
          draw: ['c4f7:green', 'f4c7:green', 'c4:green', 'f4:green'],
        },
      ],
      mistakes: [
        'Đặt hết Tốt trên cùng màu với Tượng duy nhất còn lại của mình.',
        'Đổi Tượng tốt lấy Mã của đối thủ mà không có lý do cụ thể, mất cặp Tượng.',
        'Để Tượng xấu ở mãi trong chuỗi Tốt thay vì đưa nó ra ngoài hoặc đổi đi.',
      ],
      ask: [
        'Tốt của tôi đứng cùng màu hay khác màu với Tượng?',
        'Thế cờ mở hay kín? Tượng hay Mã tốt hơn?',
        'Tôi có đang cho đi cặp Tượng chỉ vì một lợi nhỏ không?',
      ],
      quiz: [
        {
          fen: 'r1b3k1/1p3ppp/4pn2/p2p4/3P4/2PB1N2/PP3PPP/5RK1 b - - 0 1',
          orientation: 'b',
          prompt: 'Đen đi. Tượng c8 xấu. Nước nào bắt đầu đưa nó ra ngoài chuỗi Tốt?',
          answers: ['b6'],
          hint: 'Con đường nào cho Tượng c8 ra ngoài chuỗi Tốt?',
          explain: '...b6 mở đường c8-a6. Tượng xấu ra khỏi chuỗi Tốt và đổi lấy Tượng tốt của Trắng.',
          draw: ['b7b6', 'c8a6'],
          engineCheck: false,
        },
      ],
      concepts: ['good-bad-bishop', 'bishop-pair'],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'strategy-pawn-weaknesses',
      title: 'Tốt yếu: cô lập, chồng, lạc hậu',
      rule: 'Tốt yếu không tự bảo vệ được: chặn ô trước nó, dồn quân vào nó, và đổi quân.',
      why: '- **Tốt cô lập**: không có Tốt bạn ở hai cột bên cạnh. Ô ngay trước nó là chỗ đặt Mã chặn lý tưởng.\n- **Tốt chồng**: hai Tốt cùng cột, không bảo vệ nhau, mất một đường tiến.\n- **Tốt lạc hậu**: bị Tốt bên cạnh bỏ lại, ô trước nó bị Tốt đối thủ giữ; nó thường đứng trên cột bán mở nên Xe dễ nhắm.\n\n**Tấn công**: chặn ô trước Tốt bằng Mã, đưa Xe lên cột, đổi quân để không còn ai giúp nó.\n\n**Khi nào không quan trọng**: bên có Tốt yếu đổi lại được quân hoạt động, cột mở, cặp Tượng hoặc đòn tấn công.',
      examples: [
        {
          title: 'Tốt cô lập d4: chặn bằng Mã',
          fen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N1BN2/PP2BPPP/R2Q1RK1 b - - 0 1',
          note: 'Tốt d4 của Trắng cô lập: không có Tốt c hay e. Ô d5 phía trước nó là ô chặn. Đen đặt Mã vào đó thì Tốt d4 không tiến được và Mã không mất lực.',
          draw: ['d4:red', 'd5:yellow', 'f6d5:green'],
          moves: [
            { san: 'Nd5', note: 'Mã chặn trước Tốt cô lập, đồng thời nhìn c3, e3, b4, f4.', draw: ['d5c3:green', 'd5e3:green', 'd5b4:green', 'd5f4:green'] },
          ],
        },
        {
          title: 'Tốt chồng c2-c3: chưa chắc là yếu',
          fen: 'r4rk1/pp1n1ppp/2p1pn2/3p4/3P4/2PBP3/P1P2PPP/R1B2RK1 w - - 0 1',
          note: 'Trắng có Tốt chồng c2-c3 nhưng bù lại có cặp Tượng và nước e3-e4 sắp tới. Tốt chồng chỉ đáng lo khi chúng thật sự bị tấn công và không có bù đắp.',
          draw: ['c2:red', 'c3:red', 'd3:green', 'c1:green', 'e3e4:green'],
        },
        {
          title: 'Tốt lạc hậu d6',
          fen: 'r1bq1rk1/1p3ppp/p1np1n2/4p3/4P3/2N1BN2/PPP2PPP/R2Q1RK1 w - - 0 1',
          note: 'Tốt d6 của Đen lạc hậu: Tốt e5 đã đi trước, Tốt c đã mất, nên không còn Tốt nào giữ nó. Ô d5 phía trước không có Tốt Đen giữ. Mục tiêu của Trắng: cột d và ô d5.',
          draw: ['d6:red', 'd5:yellow', 'd1d6:red', 'c3d5:green'],
        },
      ],
      mistakes: [
        'Tấn công Tốt yếu bằng Tốt của mình thay vì quân: Tốt của bạn lộ ra thêm điểm yếu.',
        'Bỏ ô chặn trước Tốt cô lập của đối thủ, để Tốt đó tiến lên.',
        'Sợ Tốt chồng hoặc cô lập của mình bất kể bù đắp: đôi khi nó đáng đổi lấy hoạt động quân.',
      ],
      ask: [
        'Tốt nào của hai bên không còn Tốt bạn ở cột bên cạnh?',
        'Ô ngay trước Tốt yếu có quân tôi chặn được không?',
        'Bên có Tốt yếu có bù đắp gì (quân hoạt động, cột mở, cặp Tượng) không?',
      ],
      quiz: [
        {
          fen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N1BN2/PP2BPPP/R2Q1RK1 b - - 0 1',
          orientation: 'b',
          prompt: 'Đen đi. Tốt d4 của Trắng cô lập. Đặt quân nào ở đâu để chặn nó?',
          answers: ['Nd5'],
          hint: 'Ô ngay trước Tốt cô lập, và quân nào chặn mà không mất lực?',
          explain: 'Nd5 chặn trước Tốt d4. Mã đứng đó không mất lực, còn Tốt d4 thì bị đóng băng và phải nhờ quân giữ.',
          draw: ['f6d5', 'd4:red'],
          engineCheck: false,
        },
      ],
      concepts: ['isolated-pawn', 'doubled-pawns'],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'strategy-passed-pawns',
      title: 'Tốt thông, đa số Tốt và thế chặn',
      rule: 'Tốt thông phải tiến khi có quân hỗ trợ, còn Tốt thông của đối thủ thì chặn ngay trước nó bằng Mã.',
      why: '**Tốt thông** là Tốt không còn Tốt đối thủ ở cột mình và hai cột bên cạnh. Nó buộc quân đối thủ phải đứng canh, nên quân bạn được rảnh tay.\n\n- Tốt thông càng gần phong cấp càng mạnh. Đưa Vua và Xe hỗ trợ.\n- Xe nên đứng **sau** Tốt thông (của mình hoặc của đối thủ).\n- Tốt thông của đối thủ: đặt quân **chặn trước** nó (blockade). **Mã** chặn tốt nhất vì đứng chặn mà vẫn khống chế nhiều ô.\n\n**Đa số Tốt**: bên có nhiều Tốt hơn ở một cánh đẩy chúng để tạo Tốt thông.',
      examples: [
        {
          title: 'Tốt thông d5: đẩy khi có Vua hỗ trợ',
          fen: '2r3k1/5ppp/8/3P4/3K4/5P2/6PP/3R4 w - - 0 1',
          note: 'Tốt d5 là Tốt thông, Vua d4 đứng sau hỗ trợ, Xe d1 đứng sau Tốt. Đẩy nó lên hàng sáu để trói Xe và Vua Đen.',
          draw: ['d1d5:green', 'd4:green', 'd5d6:green'],
          moves: [
            { san: 'd6', note: 'Tốt hàng sáu: Vua và Xe Đen phải lo canh nó.', draw: ['d6d7:green'] },
            { san: 'Kf8', note: 'Vua Đen chạy về phía Tốt.' },
            { san: 'Re1', note: 'Xe sang cột e: đe doạ Re7, nơi Xe được Tốt d6 bảo vệ.', draw: ['e1e7:green'] },
            { san: 'Rc2', note: 'Đen phản công vào Tốt g2.' },
            { san: 'Kd5', note: 'Trắng không vội giữ Tốt g2: Vua tiến cùng Tốt thông quan trọng hơn.', draw: ['d5c6:green'] },
          ],
          claim: { side: 'w', pawns: 3.5 },
        },
        {
          title: 'Chặn Tốt thông bằng Mã',
          fen: 'r4rk1/5ppp/5n2/3p4/3N4/8/5PPP/R4RK1 b - - 0 1',
          note: 'Đen hơn một Tốt và Tốt d5 là Tốt thông. Nhưng Mã d4 của Trắng đã chặn ngay trước nó: Tốt không tiến được, Mã vẫn khống chế b5, c6, e6, f5.',
          draw: ['d5:red', 'd4:green', 'd4b5', 'd4f5', 'd4c6', 'd4e6'],
        },
        {
          title: 'Đa số Tốt cánh Hậu',
          fen: '4k3/pp3pp1/7p/8/8/2K4P/PPP2PP1/8 w - - 0 1',
          note: 'Trắng có 3 Tốt đối 2 ở cánh Hậu. Chỉ cần đẩy đa số đó đi đúng cách là có Tốt thông. Vua Trắng ra giữa bàn trước.',
          draw: ['a2:green', 'b2:green', 'c2:green', 'a7:red', 'b7:red'],
          moves: [
            { san: 'Kd4', note: 'Vua ra giữa bàn.' },
            { san: 'h5' },
            { san: 'c3', note: 'Tốt c tiến lên.' },
            { san: 'Ke7' },
            { san: 'Kd5', note: 'Vua Trắng chiếm d5, ngăn Vua Đen sang cánh Hậu.', draw: ['d5c6:green'] },
            { san: 'Kd7' },
            { san: 'c4', note: 'Đa số Tốt bắt đầu tiến.' },
            { san: 'h4' },
            { san: 'b4', note: 'Ba Tốt Trắng sắp tạo Tốt thông, Vua Đen bị chặn ở xa.', draw: ['b4b5:green', 'c4c5:green'] },
          ],
          claim: { side: 'w', pawns: 3 },
        },
      ],
      mistakes: [
        'Đẩy Tốt thông một mình khi quân hỗ trợ còn ở xa, để nó bị bắt.',
        'Đặt Xe trước Tốt thông của chính mình, tự chặn đường.',
        'Để Tốt thông của đối thủ đi từng bước mà không đặt quân chặn.',
        'Đẩy Tốt thông quá nhanh mà bỏ quên Vua mình bị chiếu.',
      ],
      ask: [
        'Bên nào có Tốt thông? Quân nào đứng canh nó?',
        'Tôi có đang đặt quân chặn ngay trước Tốt thông của đối thủ chưa?',
        'Cánh nào tôi nhiều Tốt hơn, và tôi có thể tạo Tốt thông ở đó không?',
      ],
      quiz: [
        {
          fen: 'r4rk1/5ppp/5n2/3p4/8/1N6/5PPP/R4RK1 w - - 0 1',
          orientation: 'w',
          prompt: 'Trắng đi. Đen có Tốt thông d5. Đưa Mã tới ô chặn nó.',
          answers: ['Nd4'],
          hint: 'Ô ngay trước Tốt d5 (từ phía Đen đẩy xuống).',
          explain: 'Nd4 đứng ngay trước Tốt thông. Tốt d5 bị đóng băng, còn Mã vẫn khống chế nhiều ô.',
          draw: ['b3d4', 'd5:red'],
          engineCheck: false,
        },
      ],
      concepts: ['passed-pawn', 'push-passed-pawn', 'pawn-majority'],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'strategy-pawn-chains-space',
      title: 'Chuỗi Tốt, không gian và phá Tốt',
      rule: 'Đánh vào gốc chuỗi Tốt; bên nhiều không gian tránh đổi quân, bên chật chội tìm cách đổi.',
      why: '**Chuỗi Tốt**: các Tốt nối chéo, mỗi Tốt bảo vệ Tốt kế tiếp. Điểm yếu nằm ở **gốc** chuỗi, nơi không có Tốt giữ. Phá gốc thì cả chuỗi lung lay. Ví dụ chuỗi Trắng d4-e5: Đen đánh vào gốc d4 bằng ...c5.\n\n**Không gian** là vùng sau hàng Tốt tiến xa của bạn. Có nhiều không gian thì quân dễ đi lại; đổi quân chỉ làm bạn mất ưu thế đó. Bên chật chội nên đổi bớt quân để dễ thở.\n\n**Phá Tốt** (pawn break) như ...c5 hay ...f6 mở thế cờ khi chuỗi Tốt khoá nó lại.',
      examples: [
        {
          title: 'Chuỗi d4-e5: đánh vào gốc',
          fen: 'r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/5N2/PPP2PPP/RNBQKB1R w KQkq - 2 5',
          note: 'Trắng có chuỗi d4-e5, gốc là d4. Đen nhắm vào gốc bằng ...c5 và Mã c6. Đầu chuỗi e5 cũng bị đánh bằng ...f6. Ngược lại, Trắng có thể đánh vào Tốt e6 bằng f4-f5.',
          draw: ['c5d4:red', 'c6d4:red', 'd4:red', 'f7f6:blue', 'e5:blue', 'f2f4:green'],
        },
        {
          title: 'Maróczy: Trắng nhiều không gian',
          fen: 'r1bq1rk1/pp1nppbp/2np2p1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 b - - 2 10',
          note: 'Tốt c4 và e4 giữ d5 và b5, Mã d4 mạnh. Đen chật: Mã d7 và Tượng g7 ít ô tốt. Đen nên tìm cách đổi bớt quân, trong khi Trắng nên tránh đổi.',
          draw: ['c4:green', 'e4:green', 'd5:yellow', 'b5:yellow', 'c6d4:red', 'd7:red', 'g7:red'],
          moves: [
            { san: 'Nxd4', note: 'Đổi Mã: Đen bớt chật hơn.', draw: ['d4:green'] },
            { san: 'Bxd4', note: 'Trắng nhận lại bằng Tượng.' },
          ],
        },
      ],
      mistakes: [
        'Đẩy Tốt ngay trước chuỗi của mình, khiến Tốt đầu chuỗi thành mục tiêu không ai giữ.',
        'Đổi quân khi mình đang có nhiều không gian, làm mất lợi thế.',
        'Cố thủ trong thế chật mà không đổi quân hoặc phá Tốt để giải toả.',
      ],
      ask: [
        'Gốc chuỗi Tốt của đối thủ nằm ở đâu? Tôi tấn công nó bằng gì?',
        'Bên nào có nhiều không gian hơn? Tôi nên đổi hay tránh đổi?',
        'Có nước phá Tốt nào mở thế cờ cho tôi không?',
      ],
      quiz: [
        {
          fen: 'r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/5N2/PPP1BPPP/RNBQK2R b KQkq - 3 5',
          orientation: 'b',
          prompt: 'Đen đi. Trắng có chuỗi d4-e5. Đánh vào đâu?',
          answers: ['cxd4'],
          hint: 'Gốc chuỗi Tốt của Trắng là Tốt nào?',
          explain: '...cxd4 tấn công gốc chuỗi. Khi d4 biến mất, Tốt e5 mất chỗ dựa và Đen nhanh chóng nhắm vào nó.',
          draw: ['c5d4:red', 'c6d4:red'],
        },
      ],
      concepts: ['pawn-chain', 'space'],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'strategy-when-to-trade',
      title: 'Khi nào đổi quân',
      rule: 'Hơn quân thì đổi quân; chật chội thì đổi quân; đổi quân tốt nhất của đối thủ, giữ quân tốt của mình.',
      why: 'Hơn quân thì **đổi quân, không đổi Tốt**. Mỗi cặp quân bị đổi làm lợi thế nặng ký hơn và đối thủ còn ít quân để phản công.\n\nBên **chật chội** cũng nên đổi: ít quân thì ít vướng nhau.\n\nĐổi **quân tốt nhất của đối thủ** (Mã ở tiền đồn, Tượng tốt, Xe chiếm cột). Giữ quân tốt của bạn, đổi quân xấu của bạn.\n\nNgược lại: **kém quân hoặc đang tấn công thì tránh đổi**. Quân còn trên bàn là hy vọng phản công và là lực tấn công của bạn.',
      examples: [
        {
          title: 'Hơn Mã: đổi Xe',
          fen: '3rr1k1/pp3ppp/2p5/8/8/2N5/PP3PPP/3RR1K1 w - - 0 1',
          note: 'Trắng hơn một Mã (đổi một Tốt). Đổi cặp Xe trên cột d làm Đen mất lực phản công và Mã Trắng càng có giá trị.',
          draw: ['d1d8:green', 'd8:yellow'],
          moves: [
            { san: 'Rxd8', note: 'Đổi Xe.' },
            { san: 'Rxd8' },
            { san: 'Rd1', note: 'Đổi tiếp cặp Xe còn lại.' },
            { san: 'Rxd1+' },
            { san: 'Nxd1', note: 'Chỉ còn Mã Trắng đối Tốt Đen: Mã hơn rõ ràng, Đen không còn lực phản công.' },
          ],
          claim: { side: 'w', pawns: 1.5 },
        },
        {
          title: 'Đổi Mã tốt nhất của đối thủ',
          fen: 'r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 1',
          note: 'Mã d5 là quân tốt nhất của Đen: nó chặn Tốt d4 và khống chế c3, e3, b4, f4. Đổi nó: Nxd5.',
          draw: ['d5:red', 'c3d5:green', 'd5c3:red', 'd5e3:red'],
          moves: [
            { san: 'Nxd5', note: 'Trắng ăn Mã chặn của Đen.' },
            { san: 'exd5', note: 'Đen phải ăn lại bằng Tốt: Tốt d5 cô lập và Mã chặn biến mất.' },
          ],
        },
      ],
      mistakes: [
        'Đổi quân khi mình đang tấn công, làm nguội đòn tấn công.',
        'Hơn quân nhưng cứ giữ nguyên quân đủ cả hai bên, để đối thủ có cơ hội phản công.',
        'Đổi quân tốt của mình lấy quân xấu của đối thủ.',
        'Đổi Tốt thay vì đổi quân khi đang hơn: bạn cần Tốt để thắng tàn cuộc.',
      ],
      ask: [
        'Tôi hơn hay kém vật chất? Đổi quân giúp ai?',
        'Quân nào của đối thủ là quân tốt nhất? Đổi nó được không?',
        'Tôi đang chật hay rộng? Quân của tôi có đủ chỗ không?',
      ],
      quiz: [
        {
          fen: '2rr2k1/pp3ppp/2p5/8/8/2N5/PP3PPP/2RR2K1 w - - 0 1',
          orientation: 'w',
          prompt: 'Trắng hơn một Mã. Tìm nước đổi quân đầu tiên.',
          answers: ['Rxd8+'],
          hint: 'Cột nào hai Xe đối mặt nhau?',
          explain: 'Hơn quân thì đổi quân. Rxd8+ đổi Xe, Đen mất bớt lực để phản công.',
          draw: ['d1d8:green'],
          engineCheck: false,
        },
        {
          fen: 'r1bq1rk1/pp1nppbp/2np2p1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 b - - 2 10',
          orientation: 'b',
          prompt: 'Đen chật chội. Tìm nước đổi bớt quân.',
          answers: ['Nxd4'],
          hint: 'Mã Đen c6 nhìn vào ô nào?',
          explain: 'Nxd4 đổi Mã mạnh của Trắng. Bên chật chội cần đổi quân để có chỗ cho quân còn lại.',
          draw: ['c6d4:green'],
          engineCheck: false,
        },
      ],
      concepts: ['trade-when-ahead', 'avoid-trade-when-behind'],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'strategy-make-a-plan',
      title: 'Lập kế hoạch: đọc thế cờ, chọn mục tiêu',
      rule: 'Đọc thế cờ, chọn một mục tiêu, đưa quân về đó, và luôn hỏi đối thủ muốn gì: kế hoạch dở vẫn hơn không có kế hoạch.',
      why: 'Đọc thế cờ theo bốn mục:\n- **An toàn của Vua**: Vua ai hở hơn?\n- **Vật chất**: ai hơn quân, hơn Tốt?\n- **Hoạt động của quân**: quân nào tốt, quân nào xấu?\n- **Cấu trúc Tốt**: Tốt yếu, ô yếu, cột mở, Tốt thông.\n\nTừ đó chọn **mục tiêu** (Tốt yếu, ô yếu, Vua hở) và hỏi: quân nào chưa tham gia? Đưa nó về mục tiêu.\n\nTrước khi đi, hỏi cả **đối thủ muốn gì?** (dự phòng). Kế hoạch dở vẫn hơn đi lung tung, vì quân của bạn phối hợp với nhau.',
      examples: [
        {
          title: 'Đọc thế cờ: mục tiêu là Tốt d5',
          fen: '2rr2k1/1p2bppp/p4n2/3p4/8/2P1BN2/PP3PPP/2RR2K1 w - - 0 1',
          note: '1) Vua: cả hai an toàn. 2) Vật chất: đều. 3) Quân: hai bên cân bằng, Mã f3 có thể nhảy sang d4. 4) Cấu trúc: Tốt d5 của Đen cô lập (không có Tốt c, e). Mục tiêu: Tốt d5. Kế hoạch: Mã chặn ở d4, Xe lên cột d.',
          draw: ['d5:red', 'd4:yellow', 'f3d4:green', 'd1d4:blue'],
          moves: [
            { san: 'Nd4', note: 'Mã chặn trước Tốt cô lập, Xe d1 đỡ lưng.', draw: ['d4:green', 'd1d4:blue'] },
          ],
        },
        {
          title: 'Một kế hoạch dài hạn: đưa quân tới ô tốt',
          fen: 'r2qr1k1/1bpnbppp/p2p1n2/1p2p3/3PP3/2P2N1P/PPBN1PP1/R1BQR1K1 w - - 5 13',
          note: 'Không có chiến thuật, nhưng có kế hoạch: quân kém nhất là Mã d2. Đọc thế cờ rồi chọn: Nf1-g3, sau đó Nf5 hoặc Nh4. Mỗi nước phục vụ một ý.',
          draw: ['d2f1', 'f1g3', 'g3f5:green'],
        },
      ],
      mistakes: [
        'Đi từng nước rời rạc, mỗi nước một ý khác nhau.',
        'Chọn kế hoạch mà không kiểm tra đối thủ định làm gì.',
        'Giữ nguyên mọi thứ chờ đối thủ sai, mà không cải thiện quân nào.',
      ],
      ask: [
        'Vua, vật chất, quân, cấu trúc Tốt: mỗi mục cho tôi biết gì?',
        'Mục tiêu của tôi là gì? Quân nào chưa tham gia?',
        'Đối thủ muốn gì sau nước vừa rồi?',
      ],
      quiz: [
        {
          fen: '2rr2k1/1p2bppp/p4n2/3p4/8/2P1BN2/PP3PPP/2RR2K1 w - - 0 1',
          orientation: 'w',
          prompt: 'Trắng đi. Mục tiêu là Tốt d5 cô lập. Nước nào chặn nó?',
          answers: ['Nd4'],
          hint: 'Ô ngay trước Tốt d5, và quân nào chặn tốt nhất?',
          explain: 'Nd4 chặn trước Tốt d5 và đặt Mã vào ô tốt nhất trên bàn. Xe sẽ lên cột d để dồn áp lực.',
          draw: ['f3d4', 'd5:red'],
          engineCheck: false,
        },
      ],
      concepts: ['make-a-plan', 'prophylaxis'],
    },
  ],
};

export default part;

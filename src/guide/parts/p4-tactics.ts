import type { GuidePart } from '../types.ts';

const part: GuidePart = {
  id: 'tactics',
  title: 'Chiến thuật',
  intro: 'Mười hai đòn chiến thuật cốt lõi: nhận ra tín hiệu trên bàn cờ, tính đúng nước và áp dụng được ngay trong ván của bạn.',
  lessons: [
    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-hanging-pieces',
      title: 'Quân treo: quân không ai giữ',
      rule: 'Trước mỗi nước đi, tìm quân không có ai bảo vệ của cả hai bên: quân treo là quân sắp rơi.',
      why: '**Quân treo** là quân không có quân nào của mình bảo vệ. Chỉ cần một quân đối thủ tấn công tới là bạn mất nó mà không được đền bù.\n\nGần như mọi đòn chiến thuật đều bắt đầu từ một quân không ai giữ: đòn đôi, ghim, xiên đều chỉ có lợi khi mục tiêu **không được bảo vệ**. Quân không ai giữ sớm muộn cũng rơi.\n\n**Cách phát hiện:** trước mỗi nước, quét cả bàn cờ và hỏi hai câu: quân nào của đối thủ không có ai giữ? quân nào của mình không có ai giữ? Sau đó tìm nước ăn, nước chiếu hoặc đòn đôi nhắm vào quân đó.',
      examples: [
        {
          title: 'Hậu ăn Tượng treo',
          fen: 'r2q1rk1/pppnbppp/4p3/3p4/3P2b1/2N1P3/PPP2PPP/R1BQKB1R w KQ - 0 1',
          note: 'Tượng đen g4 đang đứng trên đường chéo d1-g4 của Hậu trắng (ô e2 và f3 trống). Không quân đen nào bảo vệ g4: Mã d7, Tượng e7 và Hậu d8 đều không nhìn tới ô đó.',
          draw: ['d1g4:green', 'g4:red'],
          moves: [
            { san: 'Qxg4', note: 'Hậu ăn Tượng treo, được thêm 3 điểm.', draw: ['d1g4:green'] },
            { san: 'Nf6', note: 'Đen đuổi Hậu bằng Mã, đây là cách đòi lại nhịp.' },
            { san: 'Qd1', note: 'Hậu lùi về. Trắng hơn một Tượng.' },
          ],
          claim: { side: 'w', pawns: 3 },
        },
        {
          title: 'Chiếu để bắt quân treo',
          fen: 'r3k2r/pp3pbp/1q1p4/2p5/4n3/4PN2/PP3PPP/R2QKB1R w KQkq - 0 1',
          note: 'Mã đen e4 không có ai bảo vệ: Tượng g7 nhìn về b2, Hậu b6 không nhìn tới e4. Hậu trắng sang a4 sẽ vừa chiếu Vua e8 vừa tấn công Mã e4 theo hàng 4.',
          draw: ['d1a4', 'a4e8:red', 'a4e4:red', 'e4:red'],
          moves: [
            { san: 'Qa4+', note: 'Chiếu theo đường chéo a4-e8 và đồng thời nhắm vào Mã e4.', draw: ['a4e8:red', 'a4e4:red'] },
            { san: 'Kf8', note: 'Vua tránh chiếu. Chặn bằng Hậu b5 thì Qxb5+ ăn mất Hậu; Kd8 cũng không cứu được Mã.' },
            { san: 'Qxe4', note: 'Hậu ăn Mã treo. Đen có thể phản công Qxb2 nhưng Trắng vẫn hơn một Mã.', draw: ['a4e4:green'] },
          ],
          claim: { side: 'w', pawns: 3 },
        },
      ],
      mistakes: [
        'Chỉ lo cho quân đang bị đe doạ của mình mà quên quét quân treo của đối thủ.',
        'Ăn một quân "treo" mà chưa kiểm tra quân đó có được bảo vệ ngầm (bởi quân ở xa hoặc quân khác cùng đường).',
        'Để Mã, Tượng hoặc Xe lẻ loi đứng ngoài tầm bảo vệ rồi bị Hậu hoặc Mã đối thủ chiếu bắt.',
        'Đi một nước tấn công mà quên nước đó vừa làm một quân của mình thành quân treo.',
      ],
      ask: [
        'Quân nào của đối thủ không có ai bảo vệ?',
        'Quân nào của mình không có ai bảo vệ, và nước vừa rồi của đối thủ có nhắm vào nó không?',
        'Có nước ăn, chiếu hoặc đòn đôi nào bắt được quân treo này không?',
      ],
      quiz: [
        {
          fen: 'r1bkqb1r/ppp2ppp/3p1n2/1B2p3/4P3/3P4/PPPBNPPP/1KR1Q2R b - - 0 1',
          prompt: 'Đen đi. Tìm quân treo của Trắng.',
          answers: ['Qxb5'],
          hint: 'Tượng trắng b5 có quân nào bảo vệ không? Nhìn đường chéo xuất phát từ e8.',
          explain: 'Tượng b5 không ai bảo vệ, còn Hậu e8 nhìn thẳng tới nó qua d7 và c6. Qxb5 thắng một Tượng.',
          draw: ['e8b5:green', 'b5:red'],
        },
        {
          fen: 'r1bkq2r/ppp3pp/2np4/3N4/5P2/4P1Q1/PBP3PP/R2K3R b - - 0 1',
          prompt: 'Đen đi. Hậu đen có thể chiếu và bắt quân treo cùng lúc.',
          answers: ['Qh5+'],
          hint: 'Tìm ô cho Hậu vừa chiếu Vua d1 vừa tấn công Mã d5.',
          explain: 'Qh5+ chiếu Vua d1 theo đường chéo h5-d1 và tấn công Mã d5 theo hàng 5. Mã d5 không ai giữ, nên Trắng lo cho Vua xong thì mất Mã.',
          draw: ['h5d1:red', 'h5d5:red'],
        },
      ],
      concepts: ['hanging-piece'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-fork',
      title: 'Đòn đôi',
      rule: 'Một quân tấn công hai mục tiêu cùng lúc thì đối thủ chỉ cứu được một.',
      why: '**Đòn đôi** là một nước đi tạo hai đe doạ. Đối thủ chỉ được đi một nước, nên mất ít nhất một mục tiêu.\n\n**Mã** là quân đòn đôi nguy hiểm nhất: nó nhảy tới ô mà quân bị tấn công không đánh trả được. **Hậu** đòn đôi bằng nước chiếu kèm tấn công. **Tốt** đòn đôi hai quân to chỉ bằng một bước tiến, và vì quân bị tấn công đắt hơn Tốt nên rất khó ăn lại.\n\n**Cách phát hiện:** nước chiếu là mục tiêu số một vì đối thủ buộc phải đỡ. Tìm ô mà quân bạn tới được và nhìn thấy cùng lúc Vua và một quân không ai giữ, hoặc hai quân to đứng cách nhau một nước Mã hay một nước Tốt.',
      examples: [
        {
          title: 'Mã chiếu Vua và bắt Xe',
          fen: 'r3k2r/pp1b1ppp/2n1p3/1Np5/3P3q/4P3/PP3PPP/R1BQK2R w KQkq - 0 1',
          note: 'Mã trắng b5 có thể nhảy tới c7. Ô c7 trống và không quân đen nào canh nó. Từ c7 Mã chiếu Vua e8 và tấn công Xe a8.',
          draw: ['b5c7', 'c7e8:red', 'c7a8:red'],
          moves: [
            { san: 'Nc7+', note: 'Chiếu Vua và đồng thời tấn công Xe a8.', draw: ['c7e8:red', 'c7a8:red'] },
            { san: 'Ke7', note: 'Vua buộc phải chạy. Đây là cách đỡ tốt nhất.' },
            { san: 'Nxa8', note: 'Mã ăn Xe.' },
            { san: 'Rxa8', note: 'Xe h8 ăn lại Mã, nhưng Trắng đã đổi Mã lấy Xe: lời chất.' },
          ],
          claim: { side: 'w', pawns: 2.5 },
        },
        {
          title: 'Mã chiếu Vua, bắt Xe và Hậu',
          fen: 'r1bq1rk1/pp3pbp/5np1/2p5/3nP3/2N1Q3/PPP2PPP/R1B1KBNR b KQ - 0 1',
          note: 'Mã đen d4 nhảy tới c2 ăn Tốt. Không quân trắng nào bảo vệ c2. Từ c2 Mã chiếu Vua e1 và tấn công cả Xe a1 lẫn Hậu e3.',
          draw: ['d4c2', 'c2e1:red', 'c2a1:red', 'c2e3:red'],
          moves: [
            { san: 'Nxc2+', note: 'Chiếu Vua e1 và tấn công hai quân to.', draw: ['c2e1:red', 'c2a1:red', 'c2e3:red'] },
            { san: 'Ke2', note: 'Vua chỉ còn ô e2 vì Hậu d8 khống chế cả cột d.' },
            { san: 'Nxa1', note: 'Mã ăn Xe. Trắng mất chất lớn.' },
          ],
          claim: { side: 'b', pawns: 4 },
        },
        {
          title: 'Tốt đòn đôi hai Mã',
          fen: 'r2q1rk1/pp3pbp/2n1n1p1/8/3PP3/2N5/PP2BPPP/R1BQ1RK1 w - - 0 1',
          note: 'Hai Mã đen đứng ở c6 và e6. Tốt trắng d4 tiến lên d5 sẽ tấn công cả hai. Tốt d5 được Tốt e4 và Mã c3 bảo vệ; nếu Hậu d8 ăn nó thì mất Hậu.',
          draw: ['d4d5', 'd5c6:red', 'd5e6:red'],
          moves: [
            { san: 'd5', note: 'Tốt tấn công hai Mã. Đen chỉ cứu được một.', draw: ['d5c6:red', 'd5e6:red'] },
            { san: 'Ned4', note: 'Mã e6 nhảy ra d4 và tấn công Tượng e2, nhưng Mã c6 vẫn bị Tốt tấn công.' },
            { san: 'dxc6', note: 'Tốt ăn Mã c6.' },
            { san: 'bxc6', note: 'Đen ăn lại Tốt: một Mã đổi lấy một Tốt.' },
          ],
          claim: { side: 'w', pawns: 3.5 },
        },
      ],
      mistakes: [
        'Quên kiểm tra quân đòn đôi có bị ăn mất hay không (ô nhảy có được đối thủ bảo vệ không).',
        'Bỏ qua nước chiếu: đòn đôi có chiếu là mạnh nhất vì đối thủ không còn lựa chọn.',
        'Để Vua và Xe hoặc Hậu nằm cách nhau một nước Mã mà không có quân canh ô nhảy.',
        'Chỉ nghĩ Mã và Hậu mới đòn đôi được, bỏ sót đòn đôi bằng Tốt.',
      ],
      ask: [
        'Có ô nào quân mình tới được mà vừa chiếu Vua vừa tấn công thêm một quân?',
        'Hai quân to của đối thủ có đứng cách nhau một nước Mã hoặc một nước Tốt không?',
        'Ô đòn đôi có bị đối thủ ăn hoặc chặn không?',
      ],
      quiz: [
        {
          fen: 'r1b1kbnr/ppp2ppp/2n1q3/3Np3/2P5/5NP1/PP3PBP/R1BQ1RK1 w - - 0 1',
          prompt: 'Trắng đi. Tìm đòn đôi.',
          answers: ['Nxc7+'],
          hint: 'Mã d5 nhảy tới một ô chiếu Vua e8. Từ ô đó nó còn nhìn thấy quân to nào?',
          explain: 'Nxc7+ ăn Tốt c7, chiếu Vua e8 và tấn công Xe a8. Vua phải chạy rồi Mã ăn Xe.',
          draw: ['d5c7', 'c7e8:red', 'c7a8:red'],
        },
        {
          fen: '1kr1qb1r/pppb2pp/5n2/3pp3/8/1P1N1N2/PBP3PP/1KR1Q2R b - - 0 1',
          prompt: 'Đen đi. Tìm đòn đôi bằng Tốt.',
          answers: ['e4'],
          hint: 'Hai Mã trắng đứng ở d3 và f3, cách nhau một cột. Tốt đen nào đẩy tới được giữa hai Mã?',
          explain: 'e4 tấn công cả Mã d3 lẫn Mã f3, và Tốt e4 có Tốt d5 bảo vệ. Không quân trắng nào ăn được Tốt e4, nên Trắng mất một Mã.',
          draw: ['e5e4', 'e4d3:red', 'e4f3:red'],
        },
      ],
      concepts: ['fork'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-pin',
      title: 'Ghim',
      rule: 'Quân bị ghim không được (hoặc không nên) rời chỗ, nên hãy dồn lực vào nó, nhất là bằng Tốt.',
      why: '**Ghim** xảy ra khi một quân đứng giữa quân tấn công của bạn và một quân đắt hơn phía sau nó. Ghim **tuyệt đối** nếu quân phía sau là Vua: quân bị ghim không được đi (luật cờ). Ghim **tương đối** nếu phía sau là Hậu hoặc Xe: quân bị ghim vẫn đi được nhưng sẽ mất quân phía sau.\n\n**Cách khai thác:** tấn công quân bị ghim bằng Tốt (quân rẻ nhất), rồi chất thêm quân thứ hai. Quân bị ghim không thể bỏ chạy.\n\n**Cách phá ghim:** chặn đường (đặt quân vào giữa), dời quân phía sau, đuổi hoặc ăn quân đang ghim (thường bằng Tốt), hoặc ăn lại quân ghim. Hãy ngăn đối thủ làm những việc đó trước khi bạn tấn công.',
      examples: [
        {
          title: 'Ghim tuyệt đối: Tốt tấn công Mã bị ghim',
          fen: 'r3k2r/1b3p1p/1pnp1bpn/pB6/3PP2q/2N5/PP2NPPP/R1BQ1RK1 w kq - 0 1',
          note: 'Tượng b5 ghim Mã c6 vào Vua e8 (ô d7 trống). Mã bị ghim tuyệt đối nên không được đi. Đen không có quân nào chen được vào d7 và Tốt a5 không đuổi được Tượng.',
          draw: ['b5e8:red', 'c6:red', 'd4d5'],
          moves: [
            { san: 'd5', note: 'Tốt tấn công Mã c6. Mã bị ghim không thể nhảy đi.', draw: ['d5c6:red'] },
            { san: 'Kf8', note: 'Đen dời Vua cho hết ghim, nhưng Mã c6 vẫn đang bị Tốt tấn công.' },
            { san: 'dxc6', note: 'Tốt ăn Mã.' },
            { san: 'Bxc6', note: 'Tượng đen ăn lại Tốt.' },
            { san: 'Bxc6', note: 'Tượng trắng ăn nốt Tượng c6. Trắng lấy Mã và Tượng, mất một Tốt.' },
          ],
          claim: { side: 'w', pawns: 4 },
        },
        {
          title: 'Ghim tương đối: Tốt đẩy tới đúng lúc',
          fen: 'r1bq1rk1/pp3pp1/2n1pn2/6Bp/3PP3/2NB4/P1P2PPP/R2Q1RK1 w - - 0 1',
          note: 'Tượng g5 ghim Mã f6 vào Hậu d8 (ô e7 trống). Tốt h5 đã đi nên Đen không còn nước ...h6 để đuổi Tượng. Tốt e4 của Trắng có thể tiến lên tấn công Mã bị ghim.',
          draw: ['g5d8:red', 'f6:red', 'e4e5'],
          moves: [
            { san: 'e5', note: 'Tốt tấn công Mã f6. Mã nhảy đi đâu thì Bxd8 ăn Hậu.', draw: ['e5f6:red', 'g5d8:red'] },
            { san: 'Qxd4', note: 'Đen ăn Tốt d4 để phản công. Mã f6 vẫn không thoát được.' },
            { san: 'exf6', note: 'Tốt ăn Mã. Trắng hơn một quân.' },
          ],
          claim: { side: 'w', pawns: 3.5 },
        },
      ],
      mistakes: [
        'Ghim một quân rồi để đó, cho đối thủ thời gian phá ghim (ví dụ ...h6, ...Be7 hay ...Kd8).',
        'Chỉ để ý quân đang bị đe doạ trực tiếp mà bỏ sót quân đang bị ghim.',
        'Dùng quân đắt tấn công quân bị ghim thay vì dùng Tốt.',
        'Tự để quân mình bị ghim vào Hậu hoặc Vua rồi mới nhận ra.',
      ],
      ask: [
        'Quân nào của đối thủ đứng giữa một quân tấn công của mình và Vua hoặc Hậu của họ?',
        'Quân nào của mình đang bị ghim, và đối thủ có Tốt nào để tấn công nó không?',
        'Đối thủ phá ghim bằng cách nào (chặn, dời, đuổi quân ghim) và mình có ngăn được không?',
      ],
      quiz: [
        {
          fen: '1kr1qb1r/1pp3pp/2np1n2/pB6/3PP3/4BN2/PPP2P1P/1KR1Q2R w - - 0 1',
          prompt: 'Trắng đi. Khai thác đòn ghim.',
          answers: ['d5'],
          hint: 'Mã c6 của Đen bị Tượng b5 ghim vào Hậu e8. Quân rẻ nhất nào tấn công được Mã?',
          explain: 'd5 tấn công Mã c6. Mã đi đâu thì Bxe8 ăn Hậu, nên Mã không thoát và Trắng lấy được một quân.',
          draw: ['b5e8:red', 'd4d5'],
        },
        {
          fen: 'r2q1rk1/p1p2ppp/2nb4/3pp3/6bP/2N1PN2/PP3PP1/R1BQ1RK1 b - - 0 1',
          prompt: 'Đen đi. Khai thác đòn ghim.',
          answers: ['e4'],
          hint: 'Tượng g4 ghim Mã f3 vào Hậu d1. Tốt nào của Đen tiến lên tấn công được Mã f3?',
          explain: 'e4 tấn công Mã f3. Mã nhảy đi thì Bxd1 ăn Hậu; để yên thì exf3 ăn Mã. Nếu Nxe4 thì dxe4 và Mã f3 lại bị tấn công.',
          draw: ['g4d1:red', 'e5e4'],
        },
      ],
      concepts: ['pin'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-skewer',
      title: 'Đòn xiên',
      rule: 'Tấn công quân đắt trước, để khi nó tránh đi thì ăn quân đứng sau nó trên cùng đường.',
      why: '**Đòn xiên** là ghim đảo ngược: quân đắt nhất đứng **phía trước**, quân phía sau rẻ hơn hoặc không được bảo vệ. Quân đứng trước buộc phải tránh, và bạn ăn quân phía sau.\n\nChỉ quân chạy đường dài (**Xe, Tượng, Hậu**) mới xiên được. Xiên **Vua** mạnh nhất: chiếu là bắt buộc phải đáp, không còn cách nào cứu quân phía sau.\n\n**Cách phát hiện:** hai quân của đối thủ (Vua + Xe, Hậu + Xe, Hậu + quân treo) cùng nằm trên một cột, hàng hoặc đường chéo, quân đắt đứng trước. Hỏi: quân nào của mình tới được đầu đường đó mà không bị ăn hoặc chặn?',
      examples: [
        {
          title: 'Tượng chiếu Vua, xiên Xe',
          fen: '4r3/pp1k1ppp/5bn1/2p5/7q/2P1B3/PPQ1BPPP/R5K1 w - - 0 1',
          note: 'Vua đen d7 và Xe e8 nằm cùng đường chéo a4-e8, Vua đứng trước. Tượng e2 tới được b5 (đường e2-b5 trống), và không quân đen nào ăn được Tượng b5 hay chen vào c6.',
          draw: ['e2b5', 'b5d7:red', 'b5e8:red'],
          moves: [
            { san: 'Bb5+', note: 'Chiếu Vua d7. Vua phải tránh, và Xe e8 nằm ngay sau nó trên cùng đường chéo.', draw: ['b5d7:red', 'b5e8:red'] },
            { san: 'Kc7', note: 'Vua chạy khỏi đường chéo.' },
            { san: 'Bxe8', note: 'Tượng ăn Xe e8, không ai bảo vệ.', draw: ['b5e8:green'] },
          ],
          claim: { side: 'w', pawns: 4 },
        },
        {
          title: 'Tượng tấn công Hậu, xiên Xe',
          fen: '4r1k1/pp1q1pbp/5np1/2p5/8/2N5/PPQ1BPPP/R5K1 w - - 0 1',
          note: 'Hậu đen d7 và Xe e8 nằm cùng đường chéo b5-e8, Hậu đứng trước. Ô b5 được Mã c3 bảo vệ, nên Hậu đen không dám ăn Tượng.',
          draw: ['e2b5', 'b5d7:red', 'b5e8:red'],
          moves: [
            { san: 'Bb5', note: 'Tượng tấn công Hậu. Nếu Qxb5 thì Nxb5 mất Hậu.', draw: ['b5d7:red', 'b5e8:red'] },
            { san: 'Qe6', note: 'Hậu rời đường chéo, và Xe e8 bị lộ.' },
            { san: 'Bxe8', note: 'Tượng ăn Xe.' },
            { san: 'Nxe8', note: 'Mã đen ăn lại, nhưng Trắng đã đổi Tượng lấy Xe: lời chất.' },
          ],
          claim: { side: 'w', pawns: 2.5 },
        },
      ],
      mistakes: [
        'Tấn công quân rẻ trước (đòn xiên cần quân đắt đứng phía trước).',
        'Không kiểm tra Tượng, Xe xiên có bị ăn hoặc đường có bị chặn ở giữa không.',
        'Xếp Vua, Hậu và Xe thẳng hàng trên đường mở, dù chưa bị xiên.',
        'Nhầm ghim và xiên: ghim là quân rẻ che quân đắt; xiên là quân đắt che quân rẻ.',
      ],
      ask: [
        'Quân đắt của đối thủ có đứng trước một quân khác trên cùng cột, hàng hoặc đường chéo không?',
        'Mình có quân chạy đường dài nào tới được đầu đường đó an toàn không?',
        'Quân của mình có đang đứng thẳng hàng như vậy không (Vua với Xe hoặc Hậu)?',
      ],
      quiz: [
        {
          fen: '4q3/pp1k1ppp/5bn1/2p5/7r/2P1B3/PPQ1BPPP/R5K1 w - - 0 1',
          prompt: 'Trắng đi. Tìm đòn xiên.',
          answers: ['Bb5+'],
          hint: 'Vua d7 và Hậu e8 đứng trên cùng đường chéo. Tượng nào của Trắng tới được b5?',
          explain: 'Bb5+ chiếu Vua d7. Vua phải chạy khỏi đường chéo, rồi Bxe8 ăn Hậu.',
          draw: ['e2b5', 'b5d7:red', 'b5e8:red'],
        },
        {
          fen: 'r5k1/ppq1bppp/2n5/8/2P5/5NP1/PP1Q1PBP/4R1K1 b - - 0 1',
          prompt: 'Đen đi. Tìm đòn xiên.',
          answers: ['Bb4'],
          hint: 'Hậu d2 và Xe e1 đứng cùng đường chéo b4-e1. Tượng e7 của Đen tới b4 được không?',
          explain: 'Bb4 tấn công Hậu d2, và ô b4 được Mã c6 bảo vệ nên Hậu không ăn được. Hậu rời đi thì Bxe1 ăn Xe.',
          draw: ['e7b4', 'b4d2:red', 'b4e1:red'],
        },
      ],
      concepts: ['skewer'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-discovered-attack',
      title: 'Tấn công mở và chiếu mở',
      rule: 'Dời quân đang chắn đường quân phía sau: hai đe doạ trong một nước, mạnh nhất khi nước đó chiếu hoặc bắt quân to.',
      why: '**Tấn công mở** là dời quân đứng chắn để lộ đường tấn công của Xe, Tượng hoặc Hậu phía sau. Quân vừa đi tạo một đe doạ, quân vừa được mở đường tạo đe doạ thứ hai.\n\nNếu quân vừa được mở đường chiếu Vua thì gọi là **chiếu mở**: đối thủ phải đỡ chiếu ngay, và quân vừa đi được tự do tấn công bất cứ thứ gì, thường là Hậu.\n\n**Cách phát hiện:** quân của bạn đang đứng trước một Xe, Tượng hoặc Hậu của chính bạn, trên cùng đường với Vua hoặc quân to của đối thủ. Hỏi: quân chắn này nhảy tới đâu thì vừa chiếu vừa bắt quân?',
      examples: [
        {
          title: 'Chiếu mở bắt Hậu',
          fen: 'rnbqk2r/ppp2ppp/8/3pN3/8/8/PPP2PPP/R1BQR1K1 w kq - 0 1',
          note: 'Xe e1 và Vua đen e8 cùng nằm trên cột e, Mã e5 đứng giữa chặn đường. Khi Mã nhảy đi, Xe chiếu Vua. Mã nhảy tới c6 thì còn tấn công Hậu d8.',
          draw: ['e1e8:red', 'e5c6', 'c6d8:red'],
          moves: [
            { san: 'Nc6+', note: 'Chiếu mở (Xe e1 chiếu Vua e8) và đồng thời Mã tấn công Hậu d8.', draw: ['e1e8:red', 'c6d8:red'] },
            { san: 'Be6', note: 'Đen đỡ chiếu bằng Tượng. Dời Vua đi thì Nxd8 cũng ăn Hậu.' },
            { san: 'Nxd8', note: 'Mã ăn Hậu. Đen đỡ chiếu xong thì không còn kịp cứu Hậu.' },
          ],
          claim: { side: 'w', pawns: 5 },
        },
        {
          title: 'Tấn công mở nhắm vào Hậu',
          fen: 'r1b2rk1/pp2qppp/2p2n2/2P1B3/3P4/5N2/PP3PPP/R2QR1K1 w - - 0 1',
          note: 'Xe e1 nhìn Hậu đen e7 qua Tượng e5 của Trắng. Tượng e5 chỉ cần chuyển sang d6 (có Tốt c5 bảo vệ) là Xe tấn công Hậu, còn Tượng d6 tấn công nốt Xe f8 đứng sau Hậu.',
          draw: ['e1e7:red', 'e5d6', 'd6f8:red'],
          moves: [
            { san: 'Bd6', note: 'Tượng dời đi. Xe e1 tấn công Hậu e7, Tượng d6 cũng tấn công Hậu và Xe f8 đứng sau nó.', draw: ['e1e7:red', 'd6e7:red'] },
            { san: 'Qd8', note: 'Hậu phải rời cột e. Ăn Tượng bằng Qxd6 thì cxd6 mất Hậu.' },
            { san: 'Bxf8', note: 'Tượng ăn Xe f8.' },
            { san: 'Qxf8', note: 'Hậu ăn lại Tượng. Trắng đổi Tượng lấy Xe: lời chất.' },
          ],
          claim: { side: 'w', pawns: 3 },
        },
      ],
      mistakes: [
        'Dời quân chắn đi một nước vô nghĩa, bỏ phí đe doạ thứ hai.',
        'Không kiểm tra đối thủ có chen quân rẻ chặn đường vừa mở hay không.',
        'Chỉ nghĩ tới chiếu mở vào Vua, quên tấn công mở vào Hậu hoặc Xe.',
        'Phòng thủ: để Hậu hoặc Vua đứng thẳng hàng với Xe, Tượng đối thủ, chỉ cách một quân chắn có thể nhảy đi.',
      ],
      ask: [
        'Quân nào của mình đang chắn đường Xe, Tượng hoặc Hậu của chính mình?',
        'Nếu quân chắn nhảy đi, quân phía sau sẽ nhìn thấy Vua hay Hậu của đối thủ?',
        'Quân vừa đi có thể ăn quân to hoặc chiếu để đối thủ không kịp đáp không?',
      ],
      quiz: [
        {
          fen: 'rnbqkb1r/ppp2ppp/5n2/3pN3/8/8/PPP2PPP/RNBQR1K1 w kq - 0 1',
          prompt: 'Trắng đi. Tìm chiếu mở.',
          answers: ['Nc6+'],
          hint: 'Xe e1 và Vua e8 cùng cột, Mã e5 đứng giữa. Mã nhảy tới đâu thì tấn công được Hậu?',
          explain: 'Nc6+ mở cột e cho Xe chiếu Vua, đồng thời Mã tấn công Hậu d8. Đen đỡ chiếu xong thì Nxd8 ăn Hậu.',
          draw: ['e1e8:red', 'e5c6', 'c6d8:red'],
        },
        {
          fen: '1kr2b1r/pppq2pp/2n2p2/3B1P2/4P3/2N5/PPP3PP/1K1RQ2R w - - 0 1',
          prompt: 'Trắng đi. Tìm tấn công mở.',
          answers: ['Be6'],
          hint: 'Xe d1 nhìn Hậu d7 qua Tượng d5. Tượng dời đi đâu thì vừa mở đường vừa tấn công Hậu?',
          explain: 'Be6 mở cột d cho Xe d1 tấn công Hậu d7, đồng thời Tượng e6 cũng tấn công Hậu và nhìn tới Xe c8 phía sau. Hậu rời đi thì Bxc8.',
          draw: ['d1d7:red', 'd5e6', 'e6c8:red'],
        },
      ],
      concepts: ['discovered-attack'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-double-check',
      title: 'Chiếu đôi',
      rule: 'Chiếu đôi là hai quân cùng chiếu: chỉ Vua được đi, nên hãy tìm nó khi Vua đối thủ bị kẹt.',
      why: '**Chiếu đôi** là chiếu mở mà quân vừa đi cũng chiếu: hai quân chiếu cùng lúc. Không thể chặn hay ăn cả hai, nên **chỉ Vua được đi**.\n\nVì thế mọi quân khác của đối thủ vô dụng: Hậu mạnh mấy cũng không ăn được quân đang chiếu. Nếu Vua không còn ô thoát thì là **chiếu hết**; nếu còn thì bạn thường ăn được quân to mà họ không cứu nổi.\n\n**Cách phát hiện:** Vua đối thủ đứng cùng cột hoặc đường chéo với Xe hoặc Tượng của bạn, có một quân của bạn (thường là Mã) chắn giữa, và quân chắn nhảy được tới ô chiếu Vua. Các ô thoát của Vua thường bị quân của chính họ lấp kín.',
      examples: [
        {
          title: 'Chiếu đôi chiếu hết',
          fen: 'rnbqkr2/pppp1ppp/8/8/4N3/8/PPP2PPP/R1BQR1K1 w - - 0 1',
          note: 'Vua đen e8 bị Hậu d8, Xe f8, Tốt d7 và Tốt f7 vây quanh. Ô duy nhất còn trống là e7, và cột e có Xe e1 chắn bởi Mã e4.',
          draw: ['e1e8:red', 'e4d6', 'd6e8:red'],
          moves: [
            { san: 'Nd6#', note: 'Mã chiếu Vua e8 và mở cột e cho Xe e1 chiếu: chiếu đôi. Vua phải đi mà ô e7 bị Xe canh, nên chiếu hết. (Nf6# cũng chiếu hết.)', draw: ['d6e8:red', 'e1e8:red'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Chiếu đôi thắng Hậu',
          fen: 'rnb1k2r/pppq1ppp/8/8/4N3/8/PPQ2PPP/R1B1R1K1 w kq - 0 1',
          note: 'Mã e4 chắn Xe e1 trước Vua đen e8. Nf6 chiếu bằng Mã (f6 tấn công e8) và mở cột e cho Xe: chiếu đôi. Mã f6 còn tấn công Hậu d7.',
          draw: ['e1e8:red', 'e4f6', 'f6d7:red'],
          moves: [
            { san: 'Nf6+', note: 'Chiếu đôi. Tốt g7 không ăn được Mã vì chỉ Vua được đi.', draw: ['f6e8:red', 'e1e8:red', 'f6d7:red'] },
            { san: 'Kd8', note: 'Vua chạy sang d8 (Kf8 cũng không cứu được Hậu).' },
            { san: 'Nxd7', note: 'Mã ăn Hậu d7.' },
            { san: 'Bxd7', note: 'Tượng đen ăn lại Mã. Trắng đổi Mã lấy Hậu.' },
          ],
          claim: { side: 'w', pawns: 5 },
        },
      ],
      mistakes: [
        'Đỡ chiếu đôi bằng cách ăn hoặc chặn: cả hai cách này không dùng được, chỉ Vua mới đi.',
        'Phòng thủ: để Vua đứng thẳng cột hoặc đường chéo với Xe, Tượng đối thủ mà chỉ có một quân chắn giữa.',
        'Tấn công: dừng ở chiếu mở thường, không tìm nước làm cho quân vừa đi cũng chiếu.',
        'Không đếm ô thoát của Vua: còn ô thoát thì chiếu đôi thường chỉ thắng quân, chưa chắc chiếu hết.',
      ],
      ask: [
        'Quân nào của mình đang chắn đường Xe hoặc Tượng tới Vua đối thủ?',
        'Quân chắn nhảy tới ô nào thì chiếu luôn?',
        'Vua đối thủ còn ô nào để chạy? Nếu không còn thì đây là chiếu hết.',
      ],
      quiz: [
        {
          fen: '1k1rqb1r/ppp2ppp/8/3n4/8/8/PPP1PPPP/2RKQBNR b - - 0 1',
          prompt: 'Đen đi. Tìm chiếu hết bằng chiếu đôi.',
          answers: ['Nc3#', 'Ne3#'],
          hint: 'Mã d5 đứng chắn Xe d8 trước Vua d1. Mã nhảy tới ô nào thì chiếu Vua d1?',
          explain: 'Nc3# (hoặc Ne3#): Mã chiếu Vua d1 và mở cột d cho Xe d8 chiếu. Vua bị Tốt, Hậu và Xe của chính mình vây kín, ô d2 bị Xe canh: chiếu hết.',
          draw: ['d8d1:red', 'd5c3', 'c3d1:red'],
        },
        {
          fen: '2rkqbnr/ppp1pppp/8/8/3N4/8/PPP2PPP/1K1RQB1R w - - 0 1',
          prompt: 'Trắng đi. Tìm chiếu hết bằng chiếu đôi.',
          answers: ['Nc6#', 'Ne6#'],
          hint: 'Mã d4 chắn Xe d1 trước Vua d8. Mã nhảy tới ô nào chiếu Vua d8?',
          explain: 'Nc6# (hoặc Ne6#): Mã chiếu Vua d8 và mở cột d cho Xe d1 chiếu. Vua bị Hậu, Xe và Tốt của chính mình vây kín, không còn ô thoát: chiếu hết.',
          draw: ['d1d8:red', 'd4c6', 'c6d8:red'],
        },
      ],
      concepts: [],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-decoy',
      title: 'Dụ quân',
      rule: 'Hy sinh một quân để ép quân đối thủ, nhất là Vua, phải đứng vào ô xấu, rồi đánh tiếp.',
      why: '**Dụ quân** (decoy) là hy sinh để kéo một quân của đối thủ tới ô mà ở đó nó bị đòn đôi, bị chiếu hết hoặc không còn giữ được vị trí quan trọng. Quân bị dụ thường là **Vua** (bắt buộc phải ăn) hoặc quân đang canh một ô then chốt.\n\nĐòn dụ thường có ba bước: nước hy sinh (thường có chiếu hoặc ăn quân khó từ chối), đối thủ ăn, rồi nước thứ hai khai thác ô mới.\n\n**Cách phát hiện:** tìm ô mà nếu Vua hay quân to của đối thủ phải đứng vào đó thì bạn có đòn thắng. Sau đó tìm nước chiếu hoặc nước ăn buộc họ phải đi vào ô ấy.',
      examples: [
        {
          title: 'Dụ Mã khỏi d7 (ván Opera)',
          fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16',
          note: 'Vua đen e8 bị Tượng g5 canh ô e7, còn Tượng f8 chắn lối f8. Chỉ Mã d7 đang chắn Xe d1 tới d8. Nếu Mã d7 bị kéo đi, Xe d8 sẽ chiếu hết.',
          draw: ['b3b8', 'd1d8:red', 'd7:red', 'g5d8:green'],
          moves: [
            { san: 'Qb8+', note: 'Hy sinh Hậu, chiếu theo hàng 8. Quân duy nhất ăn được Hậu là Mã d7.', draw: ['b3b8', 'b8e8:red'] },
            { san: 'Nxb8', note: 'Mã d7 buộc phải ăn: nó rời cột d và để Xe d1 thông tới d8.' },
            { san: 'Rd8#', note: 'Xe chiếu hết. Tượng g5 bảo vệ Xe d8; Vua không có ô thoát.', draw: ['d1d8:red', 'g5d8:green'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Dụ Vua vào f7',
          fen: '2qr2k1/5p1p/1b4p1/5N2/2B5/4Q3/1PP2PPP/6K1 w - - 0 1',
          note: 'Tượng c4 nhắm f7, Mã f5 canh e7 và g7. Nếu Vua đen buộc phải ăn trên f7 thì Hậu e3 sẽ có hai nước chiếu liên tiếp.',
          draw: ['c4f7', 'e3e7', 'f5g7', 'f5e7'],
          moves: [
            { san: 'Bxf7+', note: 'Hy sinh Tượng, chiếu Vua g8.', draw: ['c4f7', 'f7g8:red'] },
            { san: 'Kxf7', note: 'Vua ăn Tượng và bị kéo lên f7.' },
            { san: 'Qe7+', note: 'Hậu chiếu từ e7, được Mã f5 bảo vệ nên Vua không ăn được.', draw: ['e3e7', 'f5e7:green'] },
            { san: 'Kg8', note: 'Vua chỉ còn ô g8.' },
            { san: 'Qg7#', note: 'Chiếu hết: Mã f5 bảo vệ g7, Hậu canh luôn f8, h8 và f7.', draw: ['e7g7', 'f5g7:green'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
      ],
      mistakes: [
        'Ăn quân hy sinh vì tham mà không tính nước kế tiếp (nhiều quân hy sinh là mồi nhử).',
        'Hy sinh mà quên kiểm tra đối thủ có cách từ chối quân hy sinh hay không.',
        'Phòng thủ: để Vua đứng ở nơi mà một chiếu hoặc một nước ăn bắt buộc kéo nó ra ô xấu.',
        'Không tính tới cuối chuỗi: sau hy sinh, quân của mình còn đủ để kết thúc không?',
      ],
      ask: [
        'Ô nào mà nếu Vua hoặc Hậu đối thủ phải đứng vào thì mình thắng?',
        'Nước hy sinh có chiếu hoặc ăn bắt buộc không?',
        'Đối thủ có cách từ chối quân hy sinh không? Mình đã tính tới cuối chuỗi chưa?',
      ],
      quiz: [
        {
          fen: '1k6/ppp2pp1/3q4/5b2/2n5/1P4B1/P1P5/1K2RQ2 b - - 0 1',
          prompt: 'Đen đi. Dụ Vua trắng vào ô xấu.',
          answers: ['Bxc2+'],
          hint: 'Tượng f5 ăn Tốt c2 có chiếu. Vua trắng sẽ phải ăn lại và đứng ở c2: Hậu d6 sẽ làm gì tiếp?',
          explain: 'Bxc2+ Kxc2 Qd2+ Kb1 Qb2#. Vua bị kéo lên c2, rồi Hậu d2 (có Mã c4 bảo vệ) ép nó về b1 và chiếu hết ở b2.',
          draw: ['f5c2', 'd6d2', 'c4b2:green'],
        },
        {
          fen: '2kr4/ppp2ppp/1q6/4p3/4P1b1/4Q3/P2N1PPP/4KB1R b - - 0 1',
          prompt: 'Đen đi. Hy sinh Hậu để dụ Mã trắng.',
          answers: ['Qb1+'],
          hint: 'Mã d2 là quân duy nhất ăn được trên b1, và nó đang chắn cột d.',
          explain: 'Qb1+! Mã d2 buộc phải ăn (Nxb1), rồi cột d mở và Rd1# chiếu hết: Tượng g4 bảo vệ ô d1, Vua e1 không thoát.',
          draw: ['b6b1', 'd8d1:red', 'g4d1:green'],
        },
      ],
      concepts: [],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-deflection-overload',
      title: 'Đánh lạc hướng và quân quá tải',
      rule: 'Quân nào gánh hai việc thì tấn công vào một việc; hoặc ép nó rời vị trí để bỏ việc quan trọng.',
      why: '**Quân quá tải** là quân bảo vệ hai thứ cùng lúc. Bạn tấn công hoặc đổi vào một nhiệm vụ: nó không làm đủ cả hai, nên một mục tiêu rơi.\n\n**Đánh lạc hướng** (deflection) là hy sinh hoặc đổi quân để kéo quân phòng thủ rời nhiệm vụ: giữ hàng cuối, giữ ô chiếu hết, giữ quân khác. Khác với dụ quân: dụ kéo quân tới ô xấu, lạc hướng kéo quân **rời** chỗ quan trọng.\n\n**Cách phát hiện:** đếm xem mỗi quân của đối thủ đang giữ những gì. Một quân giữ hai mục tiêu, hoặc Xe vừa giữ hàng cuối vừa giữ quân khác, là quân quá tải.',
      examples: [
        {
          title: 'Hậu quá tải',
          fen: '2b1r1k1/pp1q1ppp/8/3n4/2B5/5N2/PPQ2PPP/4R1K1 w - - 0 1',
          note: 'Hậu đen d7 đang giữ hai thứ: Xe e8 (đang bị Xe e1 tấn công) và Mã d5 (đang bị Tượng c4 nhắm tới, không có Tốt nào bảo vệ). Trắng đổi vào Xe e8 để kéo Hậu đi.',
          draw: ['e1e8:red', 'c4d5:red', 'd7e8:green', 'd7d5:green'],
          moves: [
            { san: 'Rxe8+', note: 'Đổi Xe có chiếu. Đen chỉ có thể ăn lại bằng Hậu.', draw: ['e1e8:red'] },
            { san: 'Qxe8', note: 'Hậu phải rời d7 để ăn Xe, nên không còn giữ Mã d5.' },
            { san: 'Bxd5', note: 'Tượng ăn Mã d5. Quân quá tải đã làm hỏng nhiệm vụ thứ hai.', draw: ['c4d5:green'] },
            { san: 'Be6', note: 'Đen đuổi Tượng bằng Be6.' },
            { san: 'Bxe6', note: 'Tượng ăn Tượng.' },
            { san: 'Qxe6', note: 'Hậu đen ăn lại. Trắng hơn một Mã.' },
          ],
          claim: { side: 'w', pawns: 3 },
        },
        {
          title: 'Đánh lạc hướng Xe giữ hàng cuối',
          fen: '6k1/4Qppp/3r4/1q1Rbb2/5R2/8/1PP2PPP/6K1 w - - 0 1',
          note: 'Vua đen g8 bị Tốt f7, g7, h7 chặn, nên chỉ một nước chiếu trên hàng 8 là hết. Chỉ Xe d6 ăn được trên d8. Nếu Xe d6 bị kéo sang d8 thì Xe d5 sẽ chiếu tiếp.',
          draw: ['e7d8', 'd6d8:red', 'd5d8'],
          moves: [
            { san: 'Qd8+', note: 'Hy sinh Hậu, chiếu theo hàng 8. Chỉ Xe d6 ăn được.', draw: ['e7d8', 'd8g8:red'] },
            { san: 'Rxd8', note: 'Xe d6 bị kéo sang d8.' },
            { san: 'Rxd8+', note: 'Xe d5 ăn Xe d8 và chiếu. Hàng 7 toàn Tốt nên Vua không chạy được.', draw: ['d5d8'] },
            { san: 'Qe8', note: 'Chỉ còn Hậu chặn được.' },
            { san: 'Rxe8#', note: 'Chiếu hết.' },
          ],
          claim: { side: 'w', pawns: 100 },
        },
      ],
      mistakes: [
        'Nghĩ mỗi quân phòng thủ chỉ làm một việc, không đếm xem nó đang giữ những gì.',
        'Đổi quân (ví dụ Xe) mà không nhìn xem quân ăn lại có bị lạc hướng khỏi nhiệm vụ khác không.',
        'Tấn công quân quá tải bằng quân đắt hơn mục tiêu, để bị ăn lại lỗ vốn.',
        'Phòng thủ: để một quân gánh cùng lúc hàng cuối và một quân khác.',
      ],
      ask: [
        'Mỗi quân phòng thủ của đối thủ đang giữ những gì? Có quân nào giữ hai thứ?',
        'Nếu mình đổi hoặc hy sinh vào một nhiệm vụ, nhiệm vụ còn lại có sụp không?',
        'Quân nào của mình đang gánh hai nhiệm vụ?',
      ],
      quiz: [
        {
          fen: '7k/pq3ppp/1bb5/1r6/3R4/4B3/P1PQ1PPP/6K1 w - - 0 1',
          prompt: 'Trắng đi. Đánh lạc hướng để chiếu hết.',
          answers: ['Rd8+'],
          hint: 'Vua đen h8 bị Tốt f7, g7, h7 chặn. Xe d4 sang d8 chiếu: quân nào ăn được?',
          explain: 'Rd8+ Bxd8 (Tượng b6 bị kéo khỏi nhiệm vụ) Qxd8+ Be8 Qxe8#. Hàng cuối của Đen sụp vì không còn quân giữ.',
          draw: ['d4d8', 'd2d8'],
        },
        {
          fen: '1k6/ppp2pp1/8/2r5/2BBr1Q1/4R3/PPPq4/1K6 b - - 0 1',
          prompt: 'Đen đi. Đánh lạc hướng để chiếu hết.',
          answers: ['Qe1+'],
          hint: 'Vua trắng b1 bị Tốt a2, b2, c2 chặn. Hậu d2 sang e1 chiếu: quân nào ăn được?',
          explain: 'Qe1+ Rxe1 (Xe e3 bị kéo xuống hàng 1) Rxe1+ Qd1 Rxd1#. Hàng cuối của Trắng sụp.',
          draw: ['d2e1', 'e4e1'],
        },
      ],
      concepts: ['overloaded-piece'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-remove-defender',
      title: 'Loại quân bảo vệ',
      rule: 'Nếu mục tiêu chỉ do một quân giữ, hãy ăn hoặc đuổi quân giữ đó rồi mới thu hoạch mục tiêu.',
      why: 'Mục tiêu quan trọng (một quân, một ô chiếu hết) thường chỉ có **một** quân bảo vệ. Ăn quân bảo vệ đó, kể cả bằng cách đổi, hoặc đuổi nó đi bằng Tốt: mục tiêu mất chỗ dựa.\n\nKhác với đòn đôi: bạn không tấn công hai thứ cùng lúc mà **bóc lớp bảo vệ** trước. Phổ biến nhất là quân giữ ô chiếu hết (như Mã f6 giữ h7) hoặc quân giữ hàng cuối.\n\n**Cách phát hiện:** chọn mục tiêu, liệt kê các quân giữ nó. Còn đúng một quân giữ? Hỏi: ăn, đổi, chiếu hoặc dùng Tốt đuổi quân đó được không? Nhớ đếm cả quân ăn lại.',
      examples: [
        {
          title: 'Ăn Mã f6, người giữ h7',
          fen: 'r2q1rk1/ppp1bppp/2n2n2/6BQ/8/2NB4/PPP2PPP/R4RK1 w - - 0 1',
          note: 'Hậu h5 và Tượng d3 (qua e4, f5, g6) cùng nhắm h7. Chỉ Mã f6 giữ h7, vì Vua không ăn được Hậu có Tượng bảo vệ. Tượng g5 tấn công đúng Mã đó.',
          draw: ['g5f6:red', 'h5h7:green', 'd3h7:green'],
          moves: [
            { san: 'Bxf6', note: 'Ăn Mã f6, quân duy nhất giữ h7. Đe doạ Qxh7#. (Nếu Đen ăn lại Bxf6 thì Qxh7#.)', draw: ['g5f6:green', 'h5h7:green'] },
            { san: 'g6', note: 'Đen đuổi Hậu bằng Tốt g6, cách đỡ tốt nhất.' },
            { san: 'Bxe7', note: 'Trước khi Hậu bị ăn, Tượng f6 ăn nốt Tượng e7.' },
            { san: 'Qxe7', note: 'Hậu đen ăn lại Tượng.' },
            { san: 'Qh3', note: 'Hậu trắng rút an toàn. Trắng ăn Mã và Tượng, mất một Tượng: hơn một quân.' },
          ],
          claim: { side: 'w', pawns: 3 },
        },
        {
          title: 'Loại lần lượt các quân giữ hàng cuối',
          fen: '2b3k1/ppRr1ppp/1n6/8/8/3N4/P1R2PPP/6K1 w - - 0 1',
          note: 'Vua g8 bị Tốt f7, g7, h7 chặn, nên hàng 8 là hàng sống còn. Hàng 8 chỉ có Tượng c8, Mã b6 và Xe d7 giữ. Hai Xe trắng gấp đôi trên cột c sẽ loại chúng từng quân một.',
          draw: ['c7c8', 'c2c8', 'b6c8:red', 'd7d8:red'],
          moves: [
            { san: 'Rxc8+', note: 'Ăn Tượng c8 và chiếu.' },
            { san: 'Nxc8', note: 'Mã b6 ăn lại, đứng ở c8 chặn hàng 8.' },
            { san: 'Rxc8+', note: 'Xe thứ hai ăn nốt Mã c8, lại chiếu.', draw: ['c2c8:green'] },
            { san: 'Rd8', note: 'Chỉ còn Xe d7 chặn được.' },
            { san: 'Rxd8#', note: 'Chiếu hết: không còn quân đen nào giữ hàng 8.' },
          ],
          claim: { side: 'w', pawns: 100 },
        },
      ],
      mistakes: [
        'Tấn công mục tiêu mà không đếm hết quân giữ nó (đếm thiếu một quân).',
        'Ăn quân giữ nhưng quên rằng quân đối thủ ăn lại có thể thay vị trí và giữ tiếp.',
        'Dùng quân đắt ăn quân giữ rẻ khi chưa chắc thu hoạch được mục tiêu.',
        'Phòng thủ: để một quân duy nhất giữ ô chiếu hết rồi bị đổi mất.',
      ],
      ask: [
        'Mục tiêu này đang được những quân nào giữ?',
        'Có quân giữ duy nhất nào mình ăn, đổi hoặc đuổi đi được không?',
        'Quân giữ bị loại thì mình thu hoạch được gì: quân hay chiếu hết?',
      ],
      quiz: [
        {
          fen: '1kr4r/ppp2ppp/4bn2/8/qb6/2N2N2/PPPB1PPP/1KR1Q2R b - - 0 1',
          prompt: 'Đen đi. Loại quân bảo vệ.',
          answers: ['Bxc3'],
          hint: 'Hậu a4 và Tượng e6 cùng nhắm Tốt a2. Quân nào của Trắng giữ a2?',
          explain: 'Chỉ Mã c3 giữ a2 (Vua không ăn được Hậu có Tượng e6 bảo vệ). Bxc3 loại Mã đó: nếu Bxc3 thì Qxa2#. Trắng phải đỡ bằng b3 nhưng vẫn mất quân.',
          draw: ['b4c3', 'a4a2:green', 'e6a2:green'],
        },
        {
          fen: '1k6/ppp2r1p/4n3/8/8/6N1/PPP1RrPP/1K3B2 b - - 0 1',
          prompt: 'Đen đi. Loại các quân giữ hàng 1.',
          answers: ['Rxf1+'],
          hint: 'Vua trắng b1 bị Tốt a2, b2, c2 chặn. Hàng 1 được Tượng f1, Mã g3 và Xe e2 giữ: loại từng quân một.',
          explain: 'Rxf1+ Nxf1 (Mã g3 ăn lại) Rxf1+ Re1 Rxe1#. Mỗi quân giữ hàng 1 lần lượt bị loại.',
          draw: ['f2f1', 'f7f1'],
        },
      ],
      concepts: ['remove-defender'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-zwischenzug',
      title: 'Nước trung gian',
      rule: 'Trước khi ăn lại, hãy kiểm tra có nước chiếu hoặc đe doạ lớn hơn chen vào được không.',
      why: 'Khi đối thủ ăn quân của bạn, phản xạ thường là ăn lại ngay. Nhưng không bắt buộc: bạn có thể chen một **nước trung gian** (zwischenzug), thường là chiếu, ăn quân hoặc đe doạ to hơn, rồi mới ăn lại. Quân cần ăn lại vẫn đứng đó.\n\nNước trung gian đổi thứ tự trao đổi. Đối thủ tưởng đã tính xong chuỗi ăn, ăn lại, nhưng một nước chiếu chen vào làm cả chuỗi sai.\n\n**Cách phát hiện:** mỗi lần định ăn lại, hãy hỏi: có nước chiếu không? có nước ăn quân to hơn không? quân mình cần ăn lại có chạy thoát được không nếu mình chen nước khác?',
      examples: [
        {
          title: 'Chiếu trước khi ăn lại Hậu (Bẫy Voi)',
          fen: 'r1bBkb1r/pppn1ppp/8/3n4/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 7',
          note: 'Đây là Bẫy Voi: 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Nbd7 5.cxd5 exd5 6.Nxd5? Nxd5 7.Bxd8. Tượng trắng vừa ăn Hậu đen ở d8. Ăn lại Kxd8 ngay thì Đen chỉ lấy lại Tượng và thua Hậu. Hãy tìm nước chiếu trước.',
          draw: ['f8b4', 'b4e1:red', 'd8:red'],
          moves: [
            { san: 'Bb4+', note: 'Nước trung gian: Tượng chiếu Vua e1 (c3 và d2 đã trống vì Mã c3 đã bị ăn). Tượng trắng d8 vẫn chưa thoát đi đâu.', draw: ['b4e1:red'] },
            { san: 'Qd2', note: 'Trắng chỉ còn cách chặn bằng Hậu.' },
            { san: 'Bxd2+', note: 'Tượng ăn Hậu trắng, vẫn chiếu.' },
            { san: 'Kxd2', note: 'Vua ăn Tượng.' },
            { san: 'Kxd8', note: 'Giờ Đen mới ăn lại Tượng d8. Kết quả: Đen thắng một quân.' },
          ],
          claim: { side: 'b', pawns: 3 },
        },
        {
          title: 'Ăn Mã có chiếu trước khi ăn lại Tượng',
          fen: 'r1b1k2r/ppppqppp/2n2B2/4p3/3PP3/2bB4/PPPN1PPP/R2QK2R b KQkq - 0 8',
          note: 'Tượng trắng f6 tấn công Hậu e7 và Xe h8. Đen có thể ăn lại ngay Qxf6, nhưng khi đó Tượng c3 của Đen bị bxc3 và Đen mất quân. Hãy tìm nước chiếu chen vào.',
          draw: ['c3d2', 'd2e1:red', 'e7f6'],
          moves: [
            { san: 'Bxd2+', note: 'Nước trung gian: Tượng ăn Mã d2 kèm chiếu Vua e1.', draw: ['c3d2', 'd2e1:red'] },
            { san: 'Qxd2', note: 'Trắng ăn lại Tượng (Kxd2 cũng vậy).' },
            { san: 'Qxf6', note: 'Giờ Đen mới ăn Tượng f6. Đen thắng một Mã.' },
          ],
          claim: { side: 'b', pawns: 3 },
        },
      ],
      mistakes: [
        'Ăn lại theo phản xạ mà không hỏi có nước chiếu hoặc nước tốt hơn không.',
        'Chỉ tính chuỗi ăn, ăn lại và bỏ qua nước chiếu chen vào giữa.',
        'Phòng thủ: tin rằng mình đã tính xong vì đối thủ đang bị chiếu hoặc đang cần ăn lại.',
        'Chen nước trung gian khi quân cần ăn lại chạy thoát được, mất cả hai.',
      ],
      ask: [
        'Trước khi ăn lại: có nước chiếu không?',
        'Có nước ăn quân to hơn hoặc đe doạ lớn hơn không?',
        'Quân mình cần ăn lại có chạy thoát được nếu mình chen nước khác không?',
      ],
      quiz: [
        {
          fen: 'r2qkbnr/pp2pppp/8/3p4/3N4/8/PPPN1PPP/R1BbKB1R w - - 0 1',
          prompt: 'Trắng đi. Đừng ăn lại Tượng d1 vội.',
          answers: ['Bb5+'],
          hint: 'Đen vừa ăn Hậu trắng bằng Tượng d1. Có nước chiếu Vua e8 bằng Tượng trước khi ăn lại không?',
          explain: 'Bb5+ buộc Đen chặn bằng Hậu (Qd7), rồi Bxd7+ Kxd7 Kxd1: Trắng lấy lại Hậu và Tượng, thắng một quân.',
          draw: ['f1b5', 'b5e8:red'],
        },
        {
          fen: 'r2kq2r/ppp1nppp/4bB2/3pp3/3P4/2b2N2/PPPQPPPP/R2K1B1R w - - 0 1',
          prompt: 'Trắng đi. Tượng c3 đen đang tấn công Hậu d2. Có nên ăn lại ngay không?',
          answers: ['Bxe7+'],
          hint: 'Tượng f6 của Trắng tấn công Mã e7. Ăn Mã e7 có chiếu không?',
          explain: 'Bxe7+ chiếu Vua d8 trước, Qxe7 Qxc3: Trắng thắng Mã e7 và Tượng c3. Nếu Qxc3 ngay thì gxf6 và Trắng mất Tượng f6.',
          draw: ['f6e7', 'e7d8:red', 'd2c3:green'],
        },
      ],
      concepts: ['checks-captures-threats'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-back-rank',
      title: 'Chiếu hết hàng cuối và ô thoát',
      rule: 'Vua kẹt sau ba Tốt dễ bị chiếu hết ở hàng cuối: hãy tạo ô thoát (luft) khi có thời gian và tìm đòn này khi Vua đối thủ không có luft.',
      why: '**Chiếu hết hàng cuối** xảy ra khi Vua đứng ở hàng cuối, bị chính Tốt của mình chắn, và một Xe hoặc Hậu chiếu dọc theo hàng. Nó rất hay gặp vì sau khi nhập thành, Tốt f, g, h thường để nguyên.\n\nCách phòng: tạo **luft**, tức đi một Tốt trước Vua (h3, g3, h6, g6) để Vua có ô thoát. Chỉ cần một nước và đúng lúc.\n\n**Cách phát hiện (tấn công):** Vua đối thủ không có luft, hàng cuối chỉ do một Xe hoặc Hậu giữ, và bạn có quân chiếm cột mở. Hỏi: nếu đổi hoặc hy sinh để kéo quân giữ hàng cuối đi thì có chiếu hết không?',
      examples: [
        {
          title: 'Hy sinh Xe, Hậu chiếu hết',
          fen: '3r2k1/1p2Rppp/p7/q7/8/8/PPP1QPPP/6K1 w - - 0 1',
          note: 'Vua đen g8 bị Tốt f7, g7, h7 chặn, và hàng 8 chỉ có Xe d8 giữ. Trắng có Xe e7 với Hậu e2 xếp phía sau trên cột e.',
          draw: ['e7e8', 'e2e8:red', 'd8e8:green'],
          moves: [
            { san: 'Re8+', note: 'Hy sinh Xe. Đen chỉ có Xe d8 ăn được.', draw: ['e7e8'] },
            { san: 'Rxe8', note: 'Xe d8 ăn Xe nhưng đã đứng vào e8.' },
            { san: 'Qxe8#', note: 'Hậu ăn Xe và chiếu hết: Vua không có luft.', draw: ['e2e8:green'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Tạo luft đúng lúc',
          fen: '3r2k1/1p2Rppp/p7/q7/8/8/PPP1QPPP/6K1 b - - 0 1',
          note: 'Cùng thế cờ nhưng đến lượt Đen. Đen đang bị đe doạ Re8+ chiếu hết hàng cuối. Cách rẻ nhất là tạo luft ngay (g6 và h5 cũng được).',
          draw: ['h7h6', 'g8h7:green', 'e7e8:red'],
          moves: [
            { san: 'h6', note: 'Luft: Vua có ô h7 để thoát.' },
            { san: 'Re8+', note: 'Trắng thử đòn cũ.', draw: ['e7e8:red'] },
            { san: 'Rxe8', note: 'Xe d8 ăn Xe.' },
            { san: 'Qxe8+', note: 'Hậu ăn lại với chiếu.' },
            { san: 'Kh7', note: 'Vua đi h7: không còn chiếu hết, thế cờ cân bằng.', draw: ['g8h7:green'] },
          ],
        },
      ],
      mistakes: [
        'Nhập thành xong không bao giờ tạo ô thoát, tới khi bị chiếu hết mới nhận ra.',
        'Để chỉ một Xe giữ hàng cuối rồi cho đối thủ đổi hoặc hy sinh vào nó.',
        'Đổi Xe ở cột mở mà quên rằng Vua mình không có luft.',
        'Tấn công mà không kiểm tra ngược lại: Vua mình có bị chiếu hết hàng cuối sau khi đổi quân không?',
      ],
      ask: [
        'Vua mình có ô thoát (luft) không? Nếu đối thủ chiếm cột mở thì sao?',
        'Vua đối thủ có ô thoát không, và hàng cuối được mấy quân giữ?',
        'Đổi quân hoặc hy sinh nào kéo hết quân giữ hàng cuối đi?',
      ],
      quiz: [
        {
          fen: '1k6/pppq1ppp/8/8/7Q/7P/PPPr2P1/1K2R3 b - - 0 1',
          prompt: 'Đen đi. Tìm chiếu hết hàng cuối.',
          answers: ['Rd1+'],
          hint: 'Vua trắng b1 bị Tốt a2, b2, c2 chặn và hàng 1 chỉ có Xe e1 giữ. Xe d2 và Hậu d7 xếp cùng cột d.',
          explain: 'Rd1+! Rxd1 (bắt buộc) Qxd1#. Vua trắng không có luft nên chiếu hết hàng cuối.',
          draw: ['d2d1', 'd7d1', 'e1d1:red'],
        },
        {
          fen: '6k1/pppqRppp/2Q2n1b/3r2N1/4R3/8/PPP2PPP/6K1 w - - 0 1',
          prompt: 'Trắng đi. Tìm chiếu hết hàng cuối.',
          answers: ['Re8+'],
          hint: 'Hàng 8 chỉ có Mã f6 và Hậu d7 giữ. Hai Xe xếp trên cột e, Hậu c6 nhìn tới e8.',
          explain: 'Re8+ Nxe8 Rxe8+ Qxe8 Qxe8#. Mỗi quân giữ e8 bị dụ ăn lần lượt, rồi Hậu chiếu hết trên hàng cuối.',
          draw: ['e7e8', 'e4e8', 'c6e8'],
        },
      ],
      concepts: ['back-rank'],
    },

    // ---------------------------------------------------------------------------------------------
    {
      id: 'tactic-mating-patterns',
      title: 'Bốn mẫu chiếu hết thuộc lòng',
      rule: 'Thuộc bốn mẫu: Hậu kề Vua có quân bảo vệ, chiếu ngạt bằng Mã, hai Xe leo thang, và Xe kèm Mã ở góc (Arabian).',
      why: 'Chiếu hết hiếm khi là phát minh mới. Nó là những **mẫu** lặp đi lặp lại, và nhận ra mẫu giúp bạn tính nhanh và biết nên hy sinh gì.\n\n- **Hậu kề Vua + quân bảo vệ:** Qxh7# với Tượng d3 đứng sau.\n- **Chiếu ngạt (Philidor):** Vua bị chính quân mình bịt kín, Mã chiếu hết; thường mở màn bằng hy sinh Hậu.\n- **Hai Xe leo thang:** Xe thứ nhất chiếm hàng 7, Xe thứ hai chiếu hết hàng 8.\n- **Arabian:** Xe kề Vua trong góc, Mã bảo vệ Xe và canh ô thoát.\n\nVới mỗi mẫu, nhớ ba điều: quân nào chiếu, quân nào bảo vệ, ô thoát nào bị chặn.',
      examples: [
        {
          title: 'Hậu kề Vua có Tượng bảo vệ',
          fen: 'r2q1rk1/ppp2ppp/2n1b3/7Q/8/3B4/PPP2PPP/R4RK1 w - - 0 1',
          note: 'Tượng d3 nhắm h7 qua e4, f5, g6. Hậu h5 cũng nhìn h7. Vua g8 bị Xe f8 và Tốt f7, g7 chặn, và Đen không còn Mã f6 giữ h7.',
          draw: ['d3h7', 'h5h7:green', 'g8:red'],
          moves: [
            { san: 'Qxh7#', note: 'Hậu kề Vua, Tượng d3 bảo vệ nên Vua không ăn được. Cùng mẫu: Qxg7# với Tượng b2 đứng sau hoặc có Mã bảo vệ.', draw: ['h5h7', 'd3h7:green'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Chiếu ngạt (Philidor)',
          fen: 'rnb2r1k/ppp3pp/1q6/3QN3/2B5/8/PPP2PPP/R4RK1 w - - 0 1',
          note: 'Vua h8 bị Tốt g7, h7 chặn. Hậu d5 và Tượng c4 xếp trên đường chéo c4-g8 (e6 và f7 trống). Mã e5 chỉ cần một nước để tới f7.',
          draw: ['d5g8', 'c4g8:green', 'e5f7'],
          moves: [
            { san: 'Qg8+', note: 'Hy sinh Hậu. Tượng c4 bảo vệ g8 nên Vua không ăn được.', draw: ['d5g8', 'c4g8:green'] },
            { san: 'Rxg8', note: 'Xe f8 buộc phải ăn. Giờ Vua h8 bị Xe g8 và các Tốt bịt kín.' },
            { san: 'Nf7#', note: 'Mã nhảy tới f7 chiếu hết: chiếu ngạt.', draw: ['e5f7', 'f7h8:red'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Hai Xe leo thang',
          fen: '6k1/8/5pp1/7p/8/8/R4PPP/1R4K1 w - - 0 1',
          note: 'Hai Xe làm thành cái thang: Xe thứ nhất chiếm hàng 7, cắt Vua khỏi hàng 7; Xe thứ hai xuống hàng 8 chiếu hết. Đen chỉ còn Vua và Tốt.',
          draw: ['a2a7', 'b1b8', 'g8:red'],
          moves: [
            { san: 'Ra7', note: 'Xe chiếm hàng 7: Vua g8 không được bước lên hàng 7. Đe doạ Rb8#.', draw: ['a7g7:red'] },
            { san: 'Kf8', note: 'Vua sang f8; nước nào khác cũng bị Rb8#.' },
            { san: 'Rb8#', note: 'Xe thứ hai chiếu hết trên hàng 8.', draw: ['b8f8:red'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
        {
          title: 'Arabian: Xe kèm Mã ở góc',
          fen: 'q6k/5p1p/5N2/8/8/8/5PP1/6KR w - - 0 1',
          note: 'Mã f6 canh g8 và bảo vệ h7. Xe h1 nhìn thẳng cột h tới Tốt h7. Vua h8 bị kẹt trong góc.',
          draw: ['h1h7', 'f6h7:green', 'f6g8:red'],
          moves: [
            { san: 'Rxh7#', note: 'Xe ăn Tốt h7 và chiếu. Mã f6 bảo vệ Xe và canh g8; Xe h7 canh g7. Vua không còn ô thoát.', draw: ['h1h7', 'f6h7:green', 'f6g8:red'] },
          ],
          claim: { side: 'w', pawns: 100 },
        },
      ],
      mistakes: [
        'Hy sinh Hậu theo mẫu mà quên kiểm tra quân ăn lại có bị bắt buộc hay không, và ô thoát đã bị chặn chưa.',
        'Chưa thuộc mẫu nên không nhận ra khi mình chỉ cách chiếu hết một hoặc hai nước.',
        'Đặt Hậu kề Vua mà không có quân bảo vệ: Vua ăn luôn Hậu.',
        'Phòng thủ: để Vua nằm trong góc với Tốt f, g, h nguyên và một quân nhà đứng cạnh.',
      ],
      ask: [
        'Vua đối thủ còn ô thoát nào, và quân nào của chính họ đang bịt các ô đó?',
        'Quân nào của mình chiếu hết được và quân nào bảo vệ nó?',
        'Mẫu này có cần hy sinh trước (Hậu, Xe) để kéo quân giữ đi không?',
      ],
      quiz: [
        {
          fen: '1kr4r/ppp2ppp/4b3/8/q7/3B1N2/PPP2PPP/1KR1Q2R b - - 0 1',
          prompt: 'Đen đi. Tìm chiếu hết bằng Hậu và Tượng.',
          answers: ['Qxa2#'],
          hint: 'Tượng e6 nhìn a2 và Hậu a4 cũng nhìn a2. Vua b1 có thoát được không?',
          explain: 'Qxa2# Hậu ăn Tốt a2, Tượng e6 bảo vệ nên Vua b1 không ăn được. Ô c1 có Xe của chính Vua, b2 và c2 là Tốt.',
          draw: ['a4a2', 'e6a2:green'],
        },
        {
          fen: '1kr4r/ppp2ppp/8/5b2/3nq3/6Q1/PP3PPP/K1R2BNR b - - 0 1',
          prompt: 'Đen đi. Chiếu ngạt kiểu Philidor.',
          answers: ['Qb1+'],
          hint: 'Hậu hy sinh ở b1 (Tượng f5 bảo vệ). Xe c1 buộc phải ăn: Vua a1 sẽ bị bịt kín.',
          explain: 'Qb1+! Rxb1 (bắt buộc) Nc2#: Vua a1 bị Tốt a2, b2 và Xe b1 của chính mình bịt kín, Mã c2 chiếu hết.',
          draw: ['e4b1', 'f5b1:green', 'd4c2'],
        },
      ],
      concepts: ['king-safety'],
    },
  ],
};

export default part;

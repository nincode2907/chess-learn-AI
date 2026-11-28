import type { GuidePart } from '../types.ts';

const part: GuidePart = {
  id: 'sample',
  title: 'Mẫu',
  intro: 'Bài mẫu cho định dạng.',
  lessons: [
    {
      id: 'sample-fork',
      title: 'Đòn đôi của Mã',
      rule: 'Một quân tấn công hai mục tiêu cùng lúc thì đối thủ chỉ cứu được một.',
      why: 'Mỗi lượt chỉ được đi **một nước**. Nếu hai quân cùng bị tấn công, đối thủ phải bỏ một.\n\nMã là quân đòn đôi giỏi nhất vì nó tấn công mà không bị quân bị tấn công ăn lại.',
      examples: [
        {
          title: 'Mã chiếu Vua và bắt Xe',
          fen: 'r3k3/pp6/8/3N4/8/8/PPP5/4K3 w - - 0 1',
          note: 'Mã d5 có một ô vừa chiếu Vua e8 vừa tấn công Xe a8.',
          draw: ['d5c7', 'c7'],
          moves: [
            { san: 'Nc7+', note: 'Chiếu Vua và tấn công Xe cùng lúc.', draw: ['c7e8:red', 'c7a8:red'] },
            { san: 'Kd7', note: 'Vua buộc phải chạy.' },
            { san: 'Nxa8', note: 'Trắng ăn Xe.' },
          ],
          claim: { side: 'w', pawns: 2 },
        },
      ],
      mistakes: ['Chỉ nhìn một mục tiêu mà không tìm ô tấn công được hai.'],
      ask: ['Có ô nào quân mình tấn công hai thứ cùng lúc không?'],
      quiz: [
        {
          fen: 'r3k3/pp6/8/3N4/8/8/PPP5/4K3 w - - 0 1',
          prompt: 'Trắng đi. Tìm đòn đôi.',
          answers: ['Nc7+'],
          hint: 'Tìm ô mà Mã vừa chiếu Vua vừa bắt Xe.',
          explain: 'Nc7+ chiếu Vua và bắt Xe a8; Vua phải chạy, Mã ăn Xe.',
          draw: ['c7e8:red', 'c7a8:red'],
        },
      ],
      concepts: ['fork'],
    },
  ],
};

export default part;

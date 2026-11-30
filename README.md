# Chess Learn AI

Ứng dụng chạy trên máy bạn (localhost) để học cờ vua bằng cách **hiểu** thế cờ chứ không học thuộc: chơi với bot 9 level, mỗi nước đi được **Stockfish** chấm ngay, và một AI (Claude hoặc Codex CLI trên máy) giải thích bằng tiếng Việt.

Nguyên tắc: **Stockfish và bộ phân tích bàn cờ tính toán, AI chỉ diễn đạt lại cho dễ hiểu.** Nước đi nào AI nhắc mà không có trong dữ liệu của Stockfish sẽ bị gạch chân lượn sóng đỏ.

## Cài đặt

Cần:

- **Node.js 24 trở lên** (server chạy trực tiếp file `.ts` và dùng SQLite có sẵn của Node).
- **Một coach AI** (không bắt buộc, nhưng nếu không có thì chỉ còn chấm điểm và nhận xét dựng sẵn):
  - [Claude Code](https://claude.com/claude-code): cài lệnh `claude` và đăng nhập, hoặc
  - [Codex CLI](https://github.com/openai/codex): cài lệnh `codex` và đăng nhập.

```bash
git clone https://github.com/nincode2907/chess-learn-AI.git
cd chess-learn-AI
npm install
npm run dev
```

Mở http://localhost:5173.

Lần chạy đầu `npm run dev` tự tải model **Maia-3 (~46 MB)** về `public/engine/`, nên cần có mạng và mất vài chục giây. Các lần sau không tải lại. Nếu tải lỗi, bot level 1–4 tạm dùng Stockfish; chạy `npm run setup` để tải lại rồi tải lại trang.

Ứng dụng chỉ lắng nghe trên `127.0.0.1` (web cổng 5173, server coach cổng 8787), không ai khác trong mạng truy cập được.

## Chơi một ván

Ở sảnh chọn:

- **Đối thủ:** 9 level từ 800 đến 3200 Elo, cách đều 300. Mỗi thẻ hiện số ván thắng (xanh) / thua (đỏ) và tỉ lệ thắng của bạn với bot đó.
- **Bạn cầm quân:** Trắng, Đen hoặc ngẫu nhiên.
- **Chế độ:** *Học* (có phân tích, gợi ý, đi lại) hoặc *Thi đấu* (không phân tích, tổng kết ở cuối ván).
- **Coach AI:** Claude (Sonnet / Haiku / Opus) hoặc Codex (GPT-6 Luna / 6.1 Terra / 6.2 Sol).

Trong ván:

1. Bạn đi một nước. Biểu tượng chấm (!!, ★, !, ✓, ?!, ?, ??) hiện ngay ở góc ô quân vừa đi (cả nước của bot; ẩn khi chọn Tắt hoặc đang Thi đấu). Sidebar bên phải chấm loại nước (Thiên tài, Tốt nhất, Xuất sắc, Tốt, Thiếu chính xác, Sai lầm, Sai lầm nghiêm trọng), cơ hội thắng trước và sau, nước tốt hơn và biến chính.
2. Đọc xong, nhấn **Space** hoặc **Tab** để đối thủ đi. Nước của bot cũng được phân tích. (Hoặc bật **Tự động** ở góc sidebar để bot tự đi sau khoảng 0,8 giây.)
3. Rê chuột vào một nước hay một ô trong lời giảng (ví dụ `Nf3`, `e5`) để thấy mũi tên hoặc ô đó trên bàn cờ.

Công tắc ở góc sidebar:

| Công tắc | Ý nghĩa |
|---|---|
| **Đối thủ: Space / Tự động** | Bot chờ bạn nhấn phím, hay tự đi. |
| **Sơ lược / Chuyên sâu / Tắt** | Sơ lược: nhận xét ngắn dựng thẳng từ dữ liệu Stockfish, không gọi AI (AI chỉ tự thêm 1–2 câu ở nước sai lầm hoặc thiên tài, và có nút "Giải thích bằng AI" ở mọi nước). Chuyên sâu: AI giải thích từng nước. Tắt: không hiện chấm điểm, thanh cơ hội thắng hay nhận xét trong lúc chơi (vẫn hỏi coach và xin gợi ý được); bật lại thì các nước đã đi hiện nhận xét. |

Các nút và ô dưới sidebar:

- **Phân tích:** AI nói ai đang hơn, vì sao, kế hoạch gì (không nêu nước cụ thể).
- **Nước tốt nhất:** xem ngay nước tốt nhất và lý do.
- **Gợi ý:** tiết lộ dần qua 4 mức, từ mơ hồ đến nước cụ thể.
- **Ô hỏi:** gõ câu hỏi tự do ("sao không ăn tốt e5?", "nó đi nước đó làm gì?"). Coach biết 6 nước gần nhất nên hỏi cộc lốc vẫn hiểu.

Dưới bàn cờ: **Đi lại** (lùi nước, chỉ ở chế độ Học), **Xin thua**, **Ván mới**. Cuối ván có **Xem lại ván**.

## Sau ván: xem lại và luyện

- **Xem lại ván:** đồ thị cơ hội thắng theo từng nước (bấm để nhảy tới nước đó), các thời điểm then chốt, nhận xét đã lưu của từng nước. Phím ← → lùi/tiến, Home/End về đầu/cuối, Esc thoát. Bấm một ván trong "Ván gần đây" ở sảnh để mở lại.
- **Luyện lại sai lầm:** các thế cờ bạn từng đi sai (mức Sai lầm và Sai lầm nghiêm trọng) quay lại thành bài tập, ôn theo lịch giãn cách: đúng thì hỏi lại sau 1, 3, 7, 16, 35, 90 ngày; sai thì hỏi lại sau 10 phút. Chỉ lần trả lời đầu tiên được tính.
- **Hồ sơ** (cột phải ở sảnh): Elo ước lượng, độ chính xác trung bình, các lỗi hay gặp (bấm để mở bài tương ứng trong cẩm nang). Elo chỉ tính từ ván có từ 10 nước của bạn trở lên và là con số thô, không phải Elo cờ chính thức.

- **Đánh giá cá nhân (chỉ ván Thi đấu từ 10 nước trở lên):** cuối ván hiện 6 điểm 0–100: Độ chính xác, Khai cuộc, Chiến thuật, Giữ thế thắng, Chống chịu, Tàn cuộc, tính từ dữ liệu Stockfish, kèm mức tăng/giảm so với ván Thi đấu trước và trung bình 5 ván trước. Tiêu chí nào ván không đủ dữ liệu (ví dụ chưa vào tàn cuộc) thì hiện "—". Nút "Nhận xét bằng AI" cho 2–3 câu từ các con số đó. Cột Hồ sơ ở sảnh có mục "Tiến bộ" cho thấy xu hướng qua các ván. Ván Học không được so sánh vì có gợi ý và đi lại.

## Cẩm nang

Nút hình quyển sách ở sảnh và trên thanh trên cùng (mở giữa ván thì ván được giữ nguyên). Gồm **48 bài, 7 phần**: nền tảng, quy trình nghĩ mỗi nước, khai cuộc, chiến thuật, chiến lược, tàn cuộc, tâm lý và cách luyện, cộng một trang **Tóm tắt một trang** (28 quy tắc để liếc trước mỗi ván).

Mỗi bài có: quy tắc một câu, vì sao, ví dụ trên bàn cờ bấm từng nước (có mũi tên, phím ← →), sai lầm hay gặp, câu tự hỏi khi chơi và bài thử kéo quân.

**Hỏi AI trong cẩm nang:** bôi đen một đoạn chưa hiểu rồi bấm "Hỏi AI về đoạn này", hoặc gõ câu hỏi vào khung trên cùng. Lưu ý phần này không có Stockfish đứng sau, AI chỉ giải thích khái niệm bằng kiến thức cờ chung; đừng tin khi nó khẳng định về một thế cờ cụ thể.

Nhãn khái niệm trên thẻ phân tích (ví dụ "Quân treo") bấm được để nhảy tới bài tương ứng.

## Dữ liệu và quyền riêng tư

- Ván đã chơi, lỗi và lịch ôn lưu trong `data/chess-learn.db` (SQLite, **không đưa vào git**). Muốn sao lưu thì chép file này. Xoá file là mất toàn bộ lịch sử.
- Cài đặt (level, màu, coach, công tắc) lưu trong trình duyệt (localStorage).
- Khi bạn dùng lời giảng AI, thế cờ và các nước vừa đi được gửi cho Claude hoặc Codex đang cài trên máy bạn, theo cấu hình của chúng. Không có gì được gửi tới server nào khác của dự án này.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy web + server coach, tải Maia-3 nếu thiếu |
| `npm run setup` | Tải lại model Maia-3 và chép file ONNX Runtime |
| `npm run build` | Build bản production vào `dist/` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Chạy test (chấm nước, phân tích thế cờ, Maia, nhận xét ngắn…) |
| `npm run verify:guide` | Kiểm toàn bộ cẩm nang: FEN, nước đi hợp lệ, và Stockfish xác nhận các đòn chiến thuật và đáp án bài thử |

Đổi cổng server coach: `PORT=9000 npm run server` (và chỉnh proxy trong `vite.config.ts`).

## Xử lý sự cố

- **"Không kết nối được server coach":** phải chạy bằng `npm run dev` (chạy riêng `vite` thì thiếu server). Kiểm tra cổng 8787 có bị chiếm không.
- **Coach không trả lời hoặc báo lỗi:** gõ `claude` (hoặc `codex`) trong terminal xem đã đăng nhập chưa; hoặc đổi sang coach kia ở sảnh. Lần hỏi đầu tiên có thể chậm vài giây vì phải khởi động tiến trình.
- **Level 1–4 hơi giống Stockfish / có ghi chú "Chưa nạp được Maia":** model chưa tải được. Chạy `npm run setup`, rồi tải lại trang.
- **Bot nghĩ lâu ở level cao:** Stockfish chạy trong trình duyệt (bản WASM nhẹ, một luồng), mỗi nước ngắn nhất cũng mất 0,5–1,5 giây.
- **Chấm điểm báo "Đang chấm…" mãi:** tải lại trang (ván đang chơi sẽ mất; ván chưa xong không được lưu).

## Cấu trúc thư mục

- `src/core/` — engine Stockfish WASM (`engine.ts`), 9 level bot (`bot.ts`), bot giống người Maia-3 (`maia.ts`), chấm nước (`grade.ts`), phân tích thế cờ (`features.ts`), nhận xét ngắn (`quick.ts`), kho khái niệm (`concepts.ts`), bản dữ kiện gửi coach (`brief.ts`).
- `src/components/`, `src/App.tsx` — giao diện (ván cờ, sảnh, xem lại, luyện tập, cẩm nang).
- `src/guide/` — nội dung cẩm nang (`parts/*.ts`) và trang tóm tắt.
- `server/` — server cục bộ (127.0.0.1:8787): gọi Claude/Codex CLI, prompt của coach, SQLite.
- `scripts/` — tải model, kiểm tra cẩm nang.

Thêm hoặc sửa bài cẩm nang: mỗi phần là một file trong `src/guide/parts/` theo định dạng ở `src/guide/types.ts`; chạy `npm run verify:guide` để máy kiểm lại mọi thế cờ.

## Bản quyền

Giấy phép khai báo trong `package.json`: GPL-3.0-or-later (repo chưa có file LICENSE riêng). Bàn cờ dùng [Chessground](https://github.com/lichess-org/chessground) (GPL-3.0), engine là [Stockfish](https://stockfishchess.org) qua stockfish.js (GPL-3.0), model [Maia-3](https://www.maiachess.com) lấy từ CSSLab/maia-platform-frontend (GPL-3.0). Bộ quân cờ là bộ cburnett đi kèm Chessground.

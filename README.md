# Chess Learn AI

Chơi cờ với bot 9 level, mỗi nước đi được Stockfish chấm và coach AI (Claude hoặc Codex CLI trên máy) giải thích ngắn gọn bằng tiếng Việt.

## Chạy

```bash
npm install
npm run dev
```

Mở http://localhost:5173. Cần `claude` CLI đã đăng nhập (hoặc `codex`) để có lời giảng; không có thì vẫn chơi và xem chấm điểm được.

## Cách chơi

- Đi một nước → sidebar chấm loại nước, cơ hội thắng trước/sau, nước tốt hơn, lời giảng và các nước đối thủ có thể đi.
- Nhấn **Space** hoặc **Tab** để bot đi; nước của bot cũng được phân tích.
- **Gợi ý** tiết lộ dần qua 4 mức. **Đi lại** để thử nước khác. Ô hỏi cuối sidebar để hỏi coach về thế cờ.
- Chế độ **Thi đấu**: không phân tích, gợi ý hay đi lại; tổng kết cuối ván.
- Ván có từ 10 nước của bạn trở lên được lưu vào hồ sơ (Elo ước lượng, lỗi hay gặp) trong `data/chess-learn.db`.

## Cấu trúc

- `src/core/` — engine Stockfish WASM (`engine.ts`), 9 level bot (`bot.ts`), bot giống người Maia-3 (`maia.ts`), chấm nước (`grade.ts`), phân tích thế cờ (`features.ts`), kho khái niệm (`concepts.ts`), bản dữ kiện gửi coach (`brief.ts`).
- `src/components/`, `src/App.tsx` — giao diện.
- `server/` — server cục bộ (127.0.0.1:8787): gọi Claude/Codex CLI, prompt của coach, SQLite.

## Lưu ý

- Sidebar có công tắc **Sơ lược / Chuyên sâu**. Sơ lược: mỗi nước một nhận xét ngắn dựng từ dữ kiện engine (`src/core/quick.ts`), không gọi AI; AI chỉ tự thêm 1–2 câu ở nước sai lầm, sai lầm nghiêm trọng hoặc thiên tài, và có nút "Giải thích bằng AI" ở mọi nước. Chuyên sâu: coach AI giải thích từng nước.
- **Cẩm nang** (nút hình quyển sách ở sảnh và trên thanh trên cùng): 48 bài chia 7 phần (nền tảng, quy trình nghĩ, khai cuộc, chiến thuật, chiến lược, tàn cuộc, tâm lý), mỗi bài có quy tắc một câu, ví dụ bấm từng nước trên bàn cờ và bài thử. Nội dung nằm ở `src/guide/parts/`; `npm run verify:guide` kiểm mọi FEN, nước đi và dùng Stockfish xác nhận các đòn chiến thuật và đáp án.
- 9 level từ 800 đến 3200 Elo, cách đều 300. Level 1–4 (800–1700) dùng [Maia-3](https://www.maiachess.com) (mạng học từ ván người thật, chạy trong trình duyệt bằng ONNX Runtime) nên sai kiểu người chứ không đi bừa; level 5–8 là Stockfish giới hạn `UCI_Elo`, level 9 là Stockfish hết sức. Elo ước lượng của bạn chỉ là con số thô.
- Model Maia-3 (~46 MB) được `npm run dev` tự tải về `public/engine/` ở lần chạy đầu (`npm run setup` để tải lại). Không tải được thì level 1–4 tạm dùng Stockfish.
- Bàn cờ dùng Chessground (GPL-3.0), engine là Stockfish.js (GPL-3.0), model Maia-3 lấy từ CSSLab/maia-platform-frontend (GPL-3.0).

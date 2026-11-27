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

- `src/core/` — engine Stockfish WASM (`engine.ts`), 9 level bot (`bot.ts`), chấm nước (`grade.ts`), phân tích thế cờ (`features.ts`), kho khái niệm (`concepts.ts`), bản dữ kiện gửi coach (`brief.ts`).
- `src/components/`, `src/App.tsx` — giao diện.
- `server/` — server cục bộ (127.0.0.1:8787): gọi Claude/Codex CLI, prompt của coach, SQLite.

## Lưu ý

- Elo của level 1–5 là ước lượng (Stockfish chỉ giới hạn sức chính thức từ ~1320). Elo ước lượng của bạn cũng chỉ là con số thô.
- Bàn cờ dùng Chessground (GPL-3.0), engine là Stockfish.js (GPL-3.0).

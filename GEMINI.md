# GEMINI.md — Luật Dự Án & Cổng Kiểm Duyệt QA (Loạn Thế Kỳ Ngọc)

## 1. Kiến trúc & Quy tắc Code
- Tech Stack: Vite + React 18 + TypeScript (`strict: true`) + Tailwind CSS + Framer Motion + Zustand + Vitest.
- Tách biệt 100% Pure TypeScript trong `src/core/` (cấm import React trong `boardEngine.ts`, `combatEngine.ts`, `progressionEngine.ts`, `elementChart.ts`, `types.ts`).
- Bố cục Mobile-first `max-width: 480px`, tương thích cả chuột PC và cảm ứng.
- Dữ liệu tĩnh (tướng, 5 chương, 15 kịch bản hội thoại JSON) đặt trong `src/data/`.

## 2. Luật Cổng Kiểm Duyệt QA Bắt Buộc (Pre-Delivery QA Gate)
Ở mọi nhiệm vụ, **tuyệt đối không báo cáo "đã xong"** cho người dùng chừng nào `@qa-playtester` chưa xác nhận PASS toàn bộ 4 cửa ải sau:
1. `npx tsc --noEmit` — 0 lỗi TypeScript.
2. `npx vitest run` — 100% unit test (Board, Combat, Progression) PASS.
3. `npm run build` — Build production thành công, 0 lỗi.
4. Kiểm tra trực quan qua `browser` subagent — mở trang thật, 0 lỗi đỏ Console, không tràn khung `480px`, chơi thử luồng chính (Hội thoại, Match-3, Kỹ năng, Lên Sao/Chuyển Chức, Gacha, F5 giữ Save).

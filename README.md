# Loạn Thế Kỳ Ngọc — Three Kingdoms Match-3 RPG (Web / HTML5)

Game **2D Match-3 RPG** chủ đề Tam Quốc xây dựng bằng **Vite + React 18 + TypeScript (`strict: true`) + Tailwind CSS + Framer Motion + Zustand + Vitest**, thiết kế chuẩn Mobile-first (`max-width: 480px`) tương thích cả chuột PC và cảm ứng.

## Chạy nhanh trên máy của bạn

```bash
git pull
npm install
npm run dev
```

## Kiểm thử tự động (QA Gate)

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

## Tính năng chính
- **Bàn cờ Match-3 7×7 (Pure TS `src/core/boardEngine.ts`):** Ghép 3/4 (`LineH`/`LineV`), L/T (`Bomb3x3`), 5 (`Rainbow`), Combo Đại Trận Pháp (2 ngọc đặc biệt), 5 loại chướng ngại vật (`WoodCrate`, `CrackedEarth`, `Fog`, `Ice`, `CountdownBarrel`), tự xáo chống kẹt bàn cờ.
- **Chiến đấu RPG & Ngũ Hành (`src/core/combatEngine.ts`):** Bắn sát thương theo cột dọc, Ghost Tile x2 Nộ, khắc chế Hỏa > Mộc > Thủy > Hỏa (`1.5x` / `0.75x`) & Quang ↔ Ám (`1.5x`), thời tiết Gió Đông Nam (`+30%` Hỏa), kỹ năng 5 danh tướng (Triệu Vân, Gia Cát Lượng, Lữ Bố, Chu Du, Điêu Thuyền) & Boss AI 5 chương.
- **Visual Novel Overlay & 15 kịch bản JSON (`src/data/dialogues/`):** Đầy đủ `PreBattle`, `MidBattle`, `PostBattle` cho 5 chương (Khăn Vàng → Hổ Lao Quan → Trường An → Quan Độ → Xích Bích), chọn nhánh tăng Hảo cảm và hiệu ứng VFX.
- **Lên Cấp, Lên Sao (1★→6★), Chuyển Chức & Gacha (`src/core/progressionEngine.ts`):** Mốc 4★ giảm `MaxMana` đi 2 viên, Chuyển Chức ở Lv40 & 4★ (Long Kỵ / Hổ Vệ / Thiên Sư / Quốc Sĩ), Điểm Tướng Đài x1/x10, tự động lưu `localStorage`.

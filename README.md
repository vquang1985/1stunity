# Loạn Thế Kỳ Ngọc (Three Kingdoms Match-3 RPG) — Unity 6

Dự án game **2D Match-3 RPG chủ đề Tam Quốc** xây dựng trên **Unity 6** theo kiến trúc **Modular MVC + Static Event Bus + Data-Driven (`ScriptableObject` & JSON)**.

## 1. Chơi thử ngay trong Unity 6

1. Kéo code mới nhất trên máy Mac:
   ```bash
   cd /Users/quangnguyen/1stunity && git pull
   ```
2. Mở dự án trong **Unity 6**, chờ Unity tải `com.unity.nuget.newtonsoft-json` và biên dịch xong script (0 Console Errors).
3. **Cách 1 (Khuyến nghị — tạo đủ Asset & Scene):**
   - Trên thanh menu Unity chọn **Tools → Loan The Ky Ngoc → Generate Starter Assets & Test Scene**.
   - Bấm nút **1. Generate Hero & Stage Data** (tạo đủ 5 Danh Tướng, Nhánh Chuyển Chức, 5 Chương trong `Assets/_Project/Data/`).
   - Bấm nút **2. Build Playable Battle Scene** (tạo và mở `Assets/_Project/Scenes/02_Battle.unity`).
   - Bấm **Play (`▶`)** để chơi thử ngay Chương 1!
4. **Cách 2 (Chơi nhanh):** Bấm thẳng **Play (`▶`)** ở bất kỳ scene trống nào — `BattleSceneBuilder` sẽ tự khởi tạo dữ liệu mẫu và dựng bàn cờ để bạn chơi thử ngay.

## 2. Checklist kiểm thử nhanh (6 hạng mục TDD)

- **Mở màn Chương 1:** Khung thoại `Ch1_Scene1.json` chạy chữ Typewriter, chọn lựa chọn A (`+10` Hảo cảm Triệu Vân) rồi vào bàn cờ.
- **Match-3 7×7:** Click 2 ô liền kề hoặc kéo vuốt; ghép 4 tạo `LineH/LineV`, ghép L/T tạo `Bomb3x3`, ghép 5 tạo `Rainbow`; đổi 2 ngọc đặc biệt tạo Combo Đại Trận Pháp; tự xáo nếu kẹt bàn cờ.
- **Khắc hệ Ngũ Hành & Cột dọc:** Ăn ngọc Thủy nạp Nộ cho Triệu Vân; bắn vào Tướng Khăn Vàng (hệ Hỏa) gây `1.5x` sát thương; cột trống thưởng **Ghost Tile x2 Nộ**.
- **Kỹ năng & Hội thoại giữa trận:** Đầy Nộ Triệu Vân bật thoại `Ch1_MidBattle.json`, bấm thẻ tướng Triệu Vân biến 3 ô thành ngọc Thủy + sát thương đơn.
- **5 Chương & Cơ chế Boss:** Dùng thanh nút `Ch1`–`Ch5` ở góc trên để chuyển nhanh sang Lữ Bố (≤50% HP khóa 4 ô `CrackedEarth`), Đổng Trác (thả `Fog`), Ô Sào (`Ice` + `CountdownBarrel`), Xích Bích (`SoutheastWind` +30% Hỏa).
- **Lên Sao 4★ & Chuyển Chức:** Bấm nút `4*/ChuyenChuc` trên thanh trên để nâng Triệu Vân lên 4★ (`MaxMana` giảm `7 → 5`), bấm lần nữa để chuyển chức *Long Kỵ Tướng* (Lv40, 4★) và lưu tự động vào `savegame.json`.

## 3. Cấu trúc mã nguồn (`Assets/_Project/`)

```text
Assets/_Project/
├── Data/                   # ScriptableObjects (Heroes, Skills, Classes, Enemies, Stages)
├── Resources/Dialogues/    # Ch1_Scene1.json, Ch1_MidBattle.json, Ch1_PostBattle.json, Ch2_MidBattle_LuBo50HP.json
├── Scenes/                 # 02_Battle.unity (sinh qua Setup Tool)
└── Scripts/
    ├── Core/               # GameEnums, ElementChart, GameEvents, SaveSystem, ProceduralArt
    ├── Data/               # HeroDataSO, SkillDataSO, ClassBranchSO, EnemyDataSO, StageConfigSO
    ├── Match3/             # TileData, MatchResult, BoardModel (Pure C#), TileView, BoardView
    ├── Combat/             # HeroRuntimeUnit, EnemyRuntimeUnit, SkillExecutor, BattleManager, BattleSceneBuilder
    ├── Dialogue/           # DialogueModels, DialogueManager
    ├── Progression/        # PlayerSaveData, ProgressionManager
    └── Editor/             # LoanTheKyNgocSetupTool
```

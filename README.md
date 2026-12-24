# 1stunity — Dự án Unity 6 kết nối với Google Antigravity

Đây là bộ khung dự án **Unity 6 (6000.x LTS)** trống, đã được cấu hình sẵn `.gitignore`, `Packages/manifest.json`, `ProjectSettings/ProjectVersion.txt` và cấu trúc thư mục `Assets/` để bạn mở nhanh bằng Unity Hub và kết nối trực tiếp với **Google Antigravity**.

## 0. Chơi thử ngay bản test Flappy Bird

Dự án đã có sẵn bản mẫu **Flappy Bird** hoàn chỉnh (tự sinh sprite 2D, vật lý, cột ống, tính điểm, lưu kỷ lục, hỗ trợ cả Legacy Input lẫn New Input System):

1. Chạy `git pull` trong thư mục `1stunity` trên máy bạn.
2. Mở dự án bằng **Unity 6**, chờ Unity biên dịch xong script.
3. **Cách nhanh nhất:** Bấm thẳng nút **Play** (`▶`) ở bất kỳ scene trống nào — `FlappyBootstrap` sẽ tự dựng toàn bộ game để bạn chơi ngay!
4. **Hoặc lưu thành Scene để chỉnh sửa trong Hierarchy:** Trên thanh menu Unity, chọn **Tools → 1stunity → Setup Flappy Bird Scene** (sẽ tạo file `Assets/Scenes/FlappyBird.unity`), rồi bấm **Play**.
5. **Điều khiển:** Nhấn `Space` / `W` / `Mũi tên lên` hoặc `Click chuột trái` để vỗ cánh bay; nhấn `Space` / `R` / `Click` để chơi lại khi Game Over.

## 1. Cấu trúc thư mục

```text
1stunity/
├── Assets/
│   ├── Art/          # Hình ảnh, sprite, texture, model
│   ├── Audio/        # Nhạc nền, hiệu ứng âm thanh
│   ├── Editor/       # Công cụ menu Unity Editor (Setup Flappy Bird Scene)
│   ├── Materials/    # Material, shader
│   ├── Prefabs/      # Prefab dùng lại
│   ├── Scenes/       # Các scene của game
│   └── Scripts/      # Code C# Flappy Bird
├── Packages/
│   └── manifest.json # Danh sách package Unity 6 tối giản
├── ProjectSettings/
│   └── ProjectVersion.txt
├── docs/
│   └── mcp_config.example.json # Mẫu cấu hình MCP Server
├── .gitignore
└── README.md
```

## 2. Mở dự án trên Unity Hub

1. Clone repo về máy cá nhân:
   ```bash
   git clone https://github.com/vquang1985/1stunity.git
   ```
2. Mở **Unity Hub** → chọn **Add** → **Add project from disk**.
3. Trỏ tới thư mục `1stunity` vừa clone.
4. Nếu máy bạn cài phiên bản Unity 6 khác `6000.0.0f1` (ví dụ `6000.0.x LTS` hoặc `6000.x`), chọn phiên bản đó khi Unity Hub hỏi.
5. Unity sẽ tự động tải package và tạo thư mục `Library/`, `UserSettings/`, cùng file `.meta` (đã có `.gitignore` bỏ qua các file cache).

## 3. Kết nối Unity với Google Antigravity

### Cách A: Cài Unity Plugin chính thức cho Antigravity (Khuyến nghị)

1. **Qua giao diện Antigravity App**:
   - Mở Antigravity → **Customizations** (hoặc **Plugins**) → tìm **Unity** → chọn **Add**.
2. **Hoặc qua Antigravity CLI**:
   ```bash
   agy plugin install https://github.com/Unity-Technologies/unity-agent-plugin
   ```
3. Kiểm tra plugin đã bật:
   ```bash
   agy plugin list
   ```
   Kết quả hiển thị `unity (enabled, ...)` là thành công.

### Cách B: Kết nối hai chiều qua Unity MCP Server (Điều khiển Scene trực tiếp)

Để Antigravity Agent có thể xem Console, tạo/chỉnh GameObject và thao tác trực tiếp trong Unity Editor:

1. **Trên Unity Editor**:
   - Cài package **AI Assistant** chính thức của Unity (hoặc MCP server như `CoplayDev/unity-mcp`).
   - Mở **Edit → Project Settings → AI → Unity MCP Server**.
   - Chấp nhận điều khoản và đảm bảo trạng thái **Unity Bridge** là **Running**.
   - Sao chép đoạn cấu hình trong mục **Integrations → Example Configuration**.
2. **Trên Google Antigravity**:
   - Mở **MCP Servers → Manage MCP Servers → View raw config** (mở file `mcp_config.json`).
   - Dán cấu hình từ Unity vào (tham khảo mẫu tại [`docs/mcp_config.example.json`](docs/mcp_config.example.json)) rồi lưu lại.
   - Bấm **Refresh** trong danh sách MCP Servers để kết nối.
3. **Thử nghiệm kết nối**:
   - Mở khung chat Agent trong Antigravity và hỏi: *"Trong scene Unity hiện tại đang có những GameObject nào?"*
   - Khi kết nối thành công, bạn sẽ thấy `antigravity-client` trong mục **Connected Clients** của Unity MCP Server.

### (Tùy chọn) Đặt Antigravity làm trình soạn thảo C# mặc định trong Unity

- Vào **Edit → Preferences → External Tools**.
- Ở mục **External Script Editor**, chọn **Antigravity**.
- Bấm **Regenerate project files**.

## 4. Lưu ý khi commit bằng Git

- Sau khi mở project lần đầu trên Unity, Unity sẽ sinh ra các file `ProjectSettings/*.asset` và `Assets/**/*.meta`. Hãy commit chúng cùng với các thay đổi code/scene để không bị mất tham chiếu prefab và script.
- Không commit thư mục `Library/`, `Temp/`, `Logs/`, `Build/`, `UserSettings/` (đã được chặn sẵn trong `.gitignore`).

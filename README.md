# 📷 Sony Alpha Studio - Remote Control & Parameter Suite v4.5

![Sony Alpha Studio Banner](https://img.shields.io/badge/Sony%20Alpha-Studio%20Pro-ff4500?style=for-the-badge&logo=sony)
![Version](https://img.shields.io/badge/version-4.5.0-00f2fe?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

Ứng dụng Desktop / Web chuyên nghiệp dành cho máy tính (Windows / macOS / Linux) hỗ trợ điều khiển toàn bộ thông số máy ảnh Sony Alpha (A7 series, A6000 series, ZV series, FX series, RX series), phát live stream HDMI 4K qua Cam Link 4K và tích hợp **Trợ Lý AI Tự Động Phân Tích Thông Số Phơi Sáng & Thư Viện Template Studio**.

---

## 🌟 Tính Năng Nổi Bật

- 🎛️ **Exposure Triad Dials**: Điều chỉnh đĩa xoay Khẩu độ ($f/1.4 - f/22$), Tốc độ màn trập ($30s - 1/8000s$), Độ nhạy ISO ($50 - 102,400$), Bù trừ phơi sáng EV, Nhiệt độ màu Kelvin ($2500K - 9900K$) & Zoom ống kính/Focus distance.
- 📹 **Elgato Cam Link 4K HDMI Live Streaming**: Nhận luồng video trực tiếp 4K/Full HD 60 FPS từ Cam Link 4K với công nghệ GPU HTML5 Video Acceleration.
- ✨ **Sony Alpha AI Assistant**: Trợ lý AI phân tích nhu cầu bằng ngôn ngữ tự nhiên (ví dụ: *"Quay bài giảng chuyên gia S-Cinetone"*, *"Chụp chân dung xóa phông"*, *"Chụp phơi sáng dải ngân hà"*) và giải thích lý do phơi sáng (AI Rationale Breakdown).
- 📚 **8 Studio Preset Templates**: 1-Click kích hoạt kịch bản chụp nhanh (Studio Beauty, Cinematic Movie, Night Astro, High-Speed Sports, Commercial Product, Golden Hour Landscape, Live Podcast, Fine Art Monochrome).
- 🪄 **HUD Viewfinder Tools**: Lưới 3x3 Grid, Tô sáng viền nét Focus Peaking, Cảnh báo cháy sáng Zebra Striping, Khung phim Điện ảnh 2.39:1 Anamorphic & Eye-AF target box.
- 📸 **Tethered Photo Gallery & Audio Engine**: Phát âm thanh màn trập cơ học Sony Alpha chân thực, chụp ảnh tethered lưu trữ kèm bộ soi thông số EXIF Data Inspector.

---

## 🛠️ Cấu Trúc Dự Án

```text
sony-alpha-studio/
├── index.html        # Giao diện chính 3 cột Sony Studio Dark UI & AI Modal
├── style.css         # Design System, Glassmorphic HUD Overlays & Sliders
├── app.js            # State Engine, PTP WebUSB Engine, Live Stream & AI Parser
├── README.md         # Hướng dẫn chi tiết dự án
└── .gitignore        # Cấu hình bỏ qua file tạm khi đẩy Git
```

---

## 🚀 Hướng Dẫn Chạy Dự Án

1. Clone repository về máy tính:
   ```bash
   git clone https://github.com/YOUR_USERNAME/sony-alpha-studio.git
   cd sony-alpha-studio
   ```

2. Chạy ứng dụng bằng Web Server cục bộ:
   ```bash
   npx serve -p 3000
   ```

3. Mở trình duyệt web và truy cập địa chỉ:
   ```text
   http://localhost:3000
   ```

---

## 📄 License
Được phát triển dưới giấy phép MIT License.

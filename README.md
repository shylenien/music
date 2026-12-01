# Hung Pham's Music Website

Trình phát nhạc web tĩnh hiện đại với giao diện Glassmorphism, hỗ trợ Dark Mode, danh sách yêu thích, hẹn giờ tắt nhạc và điều khiển bằng phím tắt.

## Tính năng chính
- **Giao diện hiện đại:** Nền mờ động theo ảnh bìa bài đang phát, hỗ trợ chế độ Sáng / Tối (`Dark Mode`), hiệu ứng đĩa CD vinyl và sóng nhạc Equalizer.
- **Lưu trạng thái tự động:** Ghi nhớ bài hát đang nghe, đoạn đang phát dở (`currentTime`), âm lượng, chế độ lặp lại / ngẫu nhiên, giao diện và danh sách yêu thích qua `localStorage`.
- **Tìm kiếm & Lọc thông minh:** Tìm bài hát theo tiếng Việt có dấu hoặc không dấu; lọc nhanh giữa `Tất cả` và `Yêu thích`.
- **Hẹn giờ tắt nhạc (Sleep Timer):** Chu kỳ `15 / 30 / 45 / 60` phút kèm đếm ngược.
- **Media Session API:** Hỗ trợ hiển thị thông tin bài hát và điều khiển trên phím media hệ thống / màn hình khóa.
- **Tối ưu tài nguyên:** Ảnh cover lazy-load kèm fallback tự động, tên file chuẩn slug ASCII thân thiện với GitHub Pages / GitHub Releases.

## Phím tắt
| Phím | Chức năng |
| :--- | :--- |
| `Space` | Phát / Tạm dừng |
| `←` / `→` | Tua lùi / tới 5 giây |
| `↑` / `↓` | Tăng / Giảm âm lượng |
| `N` / `P` | Bài tiếp / Bài trước |
| `R` / `S` | Bật/tắt Lặp lại / Ngẫu nhiên |
| `M` | Tắt / Bật tiếng |
| `T` | Đổi giao diện Sáng / Tối |
| `?` | Mở bảng phím tắt |

## Cấu trúc thư mục
```text
├── index.html
├── .gitignore
└── assets/
    ├── audio/          # File nhạc MP3 (slug không dấu)
    ├── css/style.css
    ├── img/
    │   ├── covers/     # Ảnh bìa bài hát
    │   └── ui/         # Ảnh nền mặc định & favicon.svg
    └── js/
        ├── songs.js    # Danh sách bài hát & cấu hình BASE_URL
        └── main.js     # Logic trình phát nhạc
```

## Tách nhạc sang GitHub Releases (tùy chọn)
1. Upload các file trong `assets/audio/` lên một GitHub Release.
2. Mở [`.gitignore`](.gitignore) và bỏ comment dòng `assets/audio/`.
3. Mở [`assets/js/songs.js`](assets/js/songs.js) và đổi `AUDIO_BASE_URL` sang URL tải về của Release đó.

---
Phát hành theo giấy phép [MIT License](LICENSE). © 2026 Hung Pham. All rights reserved.

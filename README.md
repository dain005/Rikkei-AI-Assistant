# Rikkei AI Learning Assistant

Chrome Extension Manifest V3 hỗ trợ học tập trên LMS Rikkei.

## Tính năng MVP

- Đọc văn bản đang hiển thị trên trang LMS.
- Đọc phụ đề từ video HTML5 nếu trang cung cấp text track/caption có thể truy cập.
- Gửi nội dung bài học và câu hỏi đến OpenAI để tóm tắt, phân tích và giải thích.
- Lưu API key trong Chrome Storage trên trình duyệt cá nhân.

## Cài đặt

1. Tải repository về máy.
2. Mở Chrome và truy cập `chrome://extensions`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked** và chọn thư mục chứa `manifest.json`.
5. Mở LMS Rikkei, nhấn biểu tượng extension.
6. Nhập OpenAI API key và nhấn **Lưu**.
7. Nhấn **Đọc nội dung trang LMS**, nhập câu hỏi rồi chọn **Phân tích và giải thích**.

## Giới hạn hiện tại

- Chỉ đọc nội dung có trong DOM và phụ đề video mà trang cho phép truy cập.
- Chưa tự tải video hoặc chuyển âm thanh thành văn bản.
- Chưa tự động chọn đáp án hoặc nộp bài.
- Cần Internet và OpenAI API key hợp lệ; chi phí API phụ thuộc mức sử dụng.

## Bảo mật

- Không commit API key, mật khẩu LMS, cookie hoặc token đăng nhập.
- API key lưu bằng `chrome.storage.local` trên trình duyệt cá nhân. Đây là bản MVP thử nghiệm, chưa phải kiến trúc bảo mật phù hợp để phát hành rộng rãi.
- Không dùng extension để tự động làm hoặc nộp bài thi chính thức.

## Cấu trúc

- `manifest.json`: cấu hình extension.
- `popup.html`, `popup.css`, `popup.js`: giao diện và xử lý.
- `content.js`: trích xuất nội dung trang LMS và phụ đề có thể truy cập.

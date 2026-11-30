# Rikkei AI Learning Assistant

Chrome Extension Manifest V3 hỗ trợ học tập trên LMS Rikkei.

## Tính năng

- Đọc văn bản đang hiển thị trên trang LMS.
- Đọc phụ đề video từ HTML5 text track nếu trang cung cấp.
- Sau khi người dùng chủ động bật, tự nhận diện video HTML5 phát/tạm dừng và chỉ ghi âm trong lúc video đang chạy.
- Khi người dùng dừng, tự gửi bản ghi đến OpenAI Audio Transcriptions API để chuyển lời giảng thành văn bản.
- Dùng transcript cùng nội dung LMS để AI tóm tắt, phân tích và giải thích.
- Lưu API key trong Chrome Storage trên trình duyệt cá nhân.

## Cài đặt

1. Tải repository về máy và giải nén.
2. Mở Chrome tại `chrome://extensions`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked** và chọn thư mục chứa `manifest.json`.
5. Mở LMS Rikkei và mở bài học có video.
6. Nhập OpenAI API key trong extension và nhấn **Lưu**.
7. Nhấn **Bắt đầu nghe video**, phát bài giảng.
8. Khi học xong, nhấn **Dừng và phiên âm**. Chờ transcript hoàn tất.
9. Nhấn **Đọc nội dung trang LMS**, nhập câu hỏi và chọn **Phân tích và giải thích**.

## Cách thu âm

- Người dùng phải chủ động bấm bắt đầu và dừng; extension không tự ghi âm khi chưa được bật. Sau khi bật, extension tự tạm dừng/tiếp tục thu âm theo trạng thái phát video HTML5.
- Âm thanh được thu từ tab Chrome hiện tại, không tải video gốc.
- Video nên được phát trong cùng tab LMS đang mở extension.
- Bản ghi được gửi đến OpenAI để phiên âm bằng model `gpt-4o-mini-transcribe`.
- API Audio Transcriptions có giới hạn tệp 25 MB. Bản ghi dài có thể vượt giới hạn; khi đó hãy chia video thành đoạn ngắn.
- Việc thu âm cần Chrome hỗ trợ tab capture và tab có âm thanh phát ra.

## Giới hạn và quyền riêng tư

- Đây là bản thử nghiệm. Chưa hỗ trợ phiên âm trực tiếp từng câu trong lúc video đang phát; transcript được tạo sau khi nhấn dừng.
- Nội dung âm thanh được gửi đến OpenAI API. Chỉ bật khi anh đồng ý xử lý âm thanh bài giảng.
- API key lưu trong `chrome.storage.local` trên máy cá nhân. Đây chưa phải kiến trúc bảo mật phù hợp để phát hành rộng rãi.
- Không commit API key, mật khẩu LMS, cookie hoặc token đăng nhập.
- Không tự động chọn hoặc nộp đáp án bài thi chính thức.

## Cấu trúc

- `manifest.json`: quyền và cấu hình extension.
- `background.js`: điều phối tab capture và offscreen document.
- `offscreen.html`, `offscreen.js`: thu âm, phát lại âm thanh tab và gọi API phiên âm.
- `popup.html`, `popup.css`, `popup.js`: giao diện và xử lý.
- `content.js`: trích xuất nội dung trang và phụ đề.
# Noël D'Or — Website Thiệp Giáng Sinh Online (GitHub Pages)

Website tạo và gửi thiệp Giáng Sinh online hoàn chỉnh bằng **HTML5, CSS3 thuần, JavaScript Vanilla (ES Modules)**, lưu trữ trực tuyến trên **Firebase Firestore & Firebase Storage**, tích hợp tạo mã QR PNG và chia sẻ qua Zalo, Facebook, Messenger. Hoạt động trực tiếp trên **GitHub Pages** tại đường dẫn dạng `https://USERNAME.github.io/REPOSITORY/` mà không cần server backend hay bước build.

## Cấu trúc dự án

```text
├── index.html              # Trang chủ Noel (cây thông, đèn vàng, tuyết rơi, mẫu thiệp)
├── create.html             # Trang tạo & chỉnh sửa thiệp, tải ảnh, xem trước trực tiếp
├── share.html              # Trang hiển thị link riêng, mã QR PNG, chia sẻ Zalo/FB/Messenger
├── card.html               # Trang người nhận mở phong bì sáp vàng & nghe nhạc Noel
├── firebase-config.js      # Cấu hình Firebase Web SDK (public client config)
├── firestore.rules         # Quy tắc bảo mật Firestore (chỉ get theo ID, cấm list/sửa/xóa)
├── storage.rules           # Quy tắc bảo mật Storage (JPG/PNG/WebP, tối đa 5 MB)
├── firebase-blueprint.json # Mô tả schema dữ liệu chuẩn
├── css/
│   ├── base.css            # Hệ màu, typography, tuyết rơi, đèn nháy, khung thiệp chung
│   ├── home.css
│   ├── create.css
│   ├── share.css
│   └── card.css
├── js/
│   ├── config.js           # Tự động tính BASE_URL cho GitHub Pages, sinh ID ngẫu nhiên
│   ├── firebase-service.js # Kết nối Firestore & Storage (ES Modules gstatic)
│   ├── templates.js        # 4 mẫu thiệp, gợi ý lời chúc & render DOM an toàn (chống XSS)
│   ├── snow.js             # Tuyết rơi & dây đèn vàng
│   ├── audio.js            # Nhạc hộp nhạc Noel bằng Web Audio API
│   ├── qr.js               # Tạo mã QR & xuất file PNG trang trí khung vàng
│   ├── vendor/qrcode.mjs   # Thư viện QR Code nhẹ nội bộ (hoạt động offline)
│   ├── home.js
│   ├── create.js
│   ├── share.js
│   └── card.js
└── assets/images/          # Ảnh nền cây thông & 4 mẫu thiệp độ phân giải cao
```

## 1. Hướng dẫn cấu hình Firebase từng bước

1. Truy cập [Firebase Console](https://console.firebase.google.com/) → chọn **Add project** (hoặc dùng dự án có sẵn).
2. Vào **Project Settings** → mục **Your apps** → chọn biểu tượng **Web (`</>`)** → đăng ký ứng dụng và sao chép object `firebaseConfig`.
3. Mở file `firebase-config.js` và dán thông tin của bạn vào (nếu bạn tạo database Firestore mặc định, đặt `firestoreDatabaseId: '(default)'`).
4. **Bật Cloud Firestore**:
   - Vào **Build → Firestore Database → Create database**.
   - Vào tab **Rules**, dán toàn bộ nội dung file `firestore.rules` và nhấn **Publish**.
5. **Bật Firebase Storage** (để lưu ảnh kỷ niệm người dùng tải lên):
   - Vào **Build → Storage → Get started**.
   - Vào tab **Rules**, dán toàn bộ nội dung file `storage.rules` và nhấn **Publish**.
6. Lưu ý bảo mật:
   - Không bao giờ đưa file `serviceAccountKey.json` hay khóa quản trị vào repository GitHub.
   - `firestore.rules` chặn `list`, `update`, `delete` để không ai có thể quét danh sách hoặc sửa/xóa thiệp của người khác.

## 2. Hướng dẫn triển khai lên GitHub Pages

1. Tạo một repository mới trên GitHub (ví dụ `christmas-card`).
2. Upload toàn bộ source code lên nhánh `main` (có thể upload trực tiếp trên web GitHub hoặc dùng `git push`).
3. Đảm bảo đã cấu hình Firebase ở mục 1.
4. Vào **Settings → Pages** trong repository GitHub.
5. Tại **Source**, chọn **Deploy from a branch**.
6. Chọn nhánh **`main`** và thư mục **`/ (root)`**.
7. Nhấn **Save** và chờ khoảng 1–2 phút để GitHub xuất bản website tại:
   ```text
   https://USERNAME.github.io/REPOSITORY/
   ```
8. Khi mở website, `js/config.js` tự động nhận diện `BASE_URL` chính xác từ đường dẫn hiện tại và sinh link thiệp dạng:
   ```text
   https://USERNAME.github.io/REPOSITORY/card.html?id=CARD_ID
   ```
   cùng mã QR tương ứng trỏ thẳng tới tấm thiệp.

## 3. Kiểm tra bảo mật & giới hạn dữ liệu

- **Ảnh cá nhân**: chỉ chấp nhận `image/jpeg`, `image/png`, `image/webp`, giới hạn tối đa **5 MB** (tự động nén nhẹ về tối đa 1400px trước khi upload).
- **Nội dung thiệp**: kiểm tra bắt buộc và độ dài tối đa ngay ở client lẫn Firestore Security Rules (`senderName ≤ 80`, `recipientName ≤ 80`, `title ≤ 100`, `message ≤ 1500`).
- **Chống XSS**: toàn bộ tên và lời chúc được render bằng `textContent`, tuyệt đối không dùng `innerHTML`.
- **Không dùng `localStorage`** làm cơ sở dữ liệu chia sẻ — mọi người nhận trên mọi thiết bị đều đọc đúng thiệp từ Firebase Firestore & Storage.
- Hãy kiểm tra và tùy chỉnh thêm `firestore.rules` / `storage.rules` (ví dụ bật App Check nếu website có lượng truy cập lớn công khai).

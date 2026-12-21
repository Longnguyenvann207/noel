/**
 * Cấu hình Firebase cho Noël D'Or (Thiệp Giáng Sinh Online).
 *
 * File này là cấu hình public phía trình duyệt (client-side Firebase Web config),
 * KHÔNG chứa service account hay khóa quản trị bí mật.
 * Quyền truy cập được bảo vệ bởi `firestore.rules` và `storage.rules`.
 *
 * Khi tự triển khai lên GitHub Pages với dự án Firebase riêng của bạn,
 * hãy thay thế các giá trị bên dưới bằng cấu hình Web App từ Firebase Console:
 * Project Settings -> General -> Your apps -> SDK setup and configuration.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyAhFKEWA6Pza_mp0CvTgpQyLz18LvoyxQM',
  authDomain: 'gen-lang-client-0394253841.firebaseapp.com',
  projectId: 'gen-lang-client-0394253841',
  storageBucket: 'gen-lang-client-0394253841.firebasestorage.app',
  messagingSenderId: '897712867916',
  appId: '1:897712867916:web:257dc61c8d7cb4050bc2e9',
  // Để trống hoặc '(default)' nếu bạn tạo database mặc định trên Firebase Console.
  firestoreDatabaseId: 'ai-studio-07615e75-4aa0-46fa-b42c-249425cde81f',
};

/**
 * Dịch vụ kết nối Firebase Firestore & Firebase Storage bằng ES Modules (CDN gstatic).
 * Hoạt động trực tiếp trên GitHub Pages mà không cần Node.js hay bước build.
 */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-storage.js';
import { firebaseConfig } from '../firebase-config.js';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_CARD_IMAGES,
  MAX_CAPTION_LENGTH,
  isValidCardId,
} from './config.js';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
export const db = dbId && dbId !== '(default)' ? getFirestore(app, dbId) : getFirestore(app);
export const storage = getStorage(app);

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

/**
 * Ghi log lỗi có cấu trúc theo chuẩn FirestoreErrorInfo.
 */
export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: true,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo));
  wrapped.cause = error;
  wrapped.code = error?.code || '';
  throw wrapped;
}

/**
 * Kiểm tra kết nối Firestore khi khởi chạy trang.
 */
let connectionTested = false;
export async function testConnection() {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Vui lòng kiểm tra cấu hình Firebase trong firebase-config.js.');
    }
  }
}

/**
 * Kiểm tra định dạng và dung lượng file ảnh tải lên.
 */
export function validateImageFile(file) {
  if (!file) return { valid: true };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      message: 'Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WebP.',
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      message: 'Dung lượng ảnh vượt quá giới hạn 5 MB. Vui lòng chọn ảnh nhẹ hơn.',
    };
  }
  return { valid: true };
}

function getSafeExtension(fileType) {
  if (fileType === 'image/png') return 'png';
  if (fileType === 'image/webp') return 'webp';
  return 'jpg';
}

/**
 * Nén ảnh nhẹ bằng Canvas trước khi upload lên Firebase Storage (tối đa 1400px) để mở thiệp nhanh.
 */
export function optimizeImageForUpload(file) {
  return new Promise((resolve) => {
    if (file.size <= 450 * 1024) {
      resolve(file);
      return;
    }
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const outType = file.type === 'image/png' && file.size < 1.5 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], `photo.${getSafeExtension(outType)}`, { type: outType }));
          } else {
            resolve(file);
          }
        },
        outType,
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

/**
 * Tải một ảnh cá nhân lên Firebase Storage theo đường dẫn /cards/{cardId}/{fileName}.
 */
export async function uploadCardImage(cardId, file, index = 0) {
  const check = validateImageFile(file);
  if (!check.valid) {
    throw new Error(check.message);
  }
  const optimized = await optimizeImageForUpload(file);
  const ext = getSafeExtension(optimized.type || file.type);
  const storagePath = `cards/${cardId}/photo-${index + 1}-${Date.now()}.${ext}`;
  const fileRef = ref(storage, storagePath);

  await uploadBytes(fileRef, optimized, {
    contentType: optimized.type || file.type,
    cacheControl: 'public, max-age=31536000',
  });
  const imageUrl = await getDownloadURL(fileRef);
  return { imageUrl, imageStoragePath: storagePath };
}

/**
 * Tải nhiều ảnh (tối đa MAX_CARD_IMAGES) lên Firebase Storage theo thứ tự, báo tiến trình qua onProgress.
 */
export async function uploadCardImages(cardId, files, onProgress) {
  const list = Array.from(files || []).slice(0, MAX_CARD_IMAGES);
  const imageUrls = [];
  const imageStoragePaths = [];

  for (let i = 0; i < list.length; i++) {
    if (typeof onProgress === 'function') {
      onProgress(i + 1, list.length);
    }
    const uploaded = await uploadCardImage(cardId, list[i], i);
    imageUrls.push(uploaded.imageUrl);
    imageStoragePaths.push(uploaded.imageStoragePath);
  }

  return {
    imageUrls,
    imageStoragePaths,
    imageUrl: imageUrls[0] || '',
    imageStoragePath: imageStoragePaths[0] || '',
  };
}

/**
 * Kiểm tra và chuẩn hóa dữ liệu thiệp khớp 100% với firebase-blueprint.json & firestore.rules.
 */
const VALID_TEMPLATES = ['royal-crimson', 'evergreen-gold', 'winter-ivory', 'candlelight-velvet'];
const VALID_MUSIC = ['we-wish', 'jingle-bells', 'silent-night', 'none'];

export function sanitizeCardInput(input) {
  const senderName = String(input.senderName || '').trim().slice(0, 80);
  const recipientName = String(input.recipientName || '').trim().slice(0, 80);
  const title = String(input.title || '').trim().slice(0, 100);
  const message = String(input.message || '').trim().slice(0, 1500);
  const templateId = VALID_TEMPLATES.includes(input.templateId) ? input.templateId : 'royal-crimson';
  const musicTrack = VALID_MUSIC.includes(input.musicTrack) ? input.musicTrack : 'we-wish';

  if (!senderName) throw new Error('Vui lòng nhập tên người gửi.');
  if (!recipientName) throw new Error('Vui lòng nhập tên người nhận.');
  if (!message) throw new Error('Vui lòng viết lời chúc Giáng Sinh.');

  return { senderName, recipientName, title, message, templateId, musicTrack };
}

/**
 * Lưu thiệp mới (hỗ trợ tối đa 6 ảnh) lên Firebase Firestore theo cardId duy nhất.
 */
export async function saveCardToFirestore(cardId, data) {
  if (!isValidCardId(cardId)) {
    throw new Error('Mã thiệp không hợp lệ.');
  }
  const clean = sanitizeCardInput(data);
  const path = `cards/${cardId}`;
  const rawUrls = Array.isArray(data.imageUrls)
    ? data.imageUrls.filter((u) => typeof u === 'string' && u).slice(0, MAX_CARD_IMAGES)
    : data.imageUrl
      ? [String(data.imageUrl).slice(0, 1000)]
      : [];
  const rawPaths = Array.isArray(data.imageStoragePaths)
    ? data.imageStoragePaths.filter((p) => typeof p === 'string' && p).slice(0, MAX_CARD_IMAGES)
    : data.imageStoragePath
      ? [String(data.imageStoragePath).slice(0, 260)]
      : [];

  const pairedLen = Math.min(rawUrls.length, rawPaths.length);
  const imageUrls = rawUrls.slice(0, pairedLen).map((u) => String(u).slice(0, 1000));
  const imageStoragePaths = rawPaths.slice(0, pairedLen).map((p) => String(p).slice(0, 260));
  const rawCaptions = Array.isArray(data.imageCaptions) ? data.imageCaptions : [];
  const imageCaptions = imageUrls.map((_, idx) =>
    String(rawCaptions[idx] || '').trim().slice(0, MAX_CAPTION_LENGTH)
  );

  const payload = {
    id: cardId,
    senderName: clean.senderName,
    recipientName: clean.recipientName,
    title: clean.title,
    message: clean.message,
    templateId: clean.templateId,
    musicTrack: clean.musicTrack,
    imageUrl: imageUrls[0] || '',
    imageStoragePath: imageStoragePaths[0] || '',
    imageUrls,
    imageStoragePaths,
    imageCaptions,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'cards', cardId), payload);
    return { ...payload, id: cardId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Lấy dữ liệu một thiệp từ Firestore theo cardId (không cần đăng nhập).
 */
export async function getCardById(cardId) {
  if (!isValidCardId(cardId)) {
    return null;
  }
  const path = `cards/${cardId}`;
  try {
    const snap = await getDoc(doc(db, 'cards', cardId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Lấy tổng số lượt thả tim của thiệp từ subcollection counters/hearts.
 */
export async function getHeartCount(cardId) {
  if (!isValidCardId(cardId)) return 0;
  const path = `cards/${cardId}/counters/hearts`;
  try {
    const snap = await getDoc(doc(db, 'cards', cardId, 'counters', 'hearts'));
    if (!snap.exists()) return 0;
    const count = snap.data()?.count;
    return typeof count === 'number' && Number.isFinite(count) ? count : 0;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Tăng bộ đếm thả tim thêm +1 bằng transaction an toàn (đúng với firestore.rules).
 */
export async function incrementHeartCount(cardId) {
  if (!isValidCardId(cardId)) return 0;
  const path = `cards/${cardId}/counters/hearts`;
  const heartRef = doc(db, 'cards', cardId, 'counters', 'hearts');
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(heartRef);
      if (!snap.exists()) {
        tx.set(heartRef, { count: 1, updatedAt: serverTimestamp() });
        return 1;
      }
      const current = typeof snap.data()?.count === 'number' ? snap.data().count : 0;
      const next = Math.min(999999, current + 1);
      tx.update(heartRef, { count: next, updatedAt: serverTimestamp() });
      return next;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

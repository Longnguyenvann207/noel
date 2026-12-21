/**
 * Kiểm tra các bất biến bảo mật cho schema ChristmasCard (đa ảnh + chú thích) và CardHeartsCounter.
 * Đồng bộ trực tiếp với `firebase-blueprint.json` và `firestore.rules`.
 */

const VALID_ID = /^[a-zA-Z0-9_-]{12,64}$/;
const MAX_IMAGES = 6;
const MAX_CAPTION_LEN = 120;
const VALID_TEMPLATES = new Set([
  'royal-crimson',
  'evergreen-gold',
  'winter-ivory',
  'candlelight-velvet',
]);
const VALID_MUSIC = new Set(['we-wish', 'jingle-bells', 'silent-night', 'none']);
const REQUIRED_KEYS = [
  'id',
  'senderName',
  'recipientName',
  'title',
  'message',
  'templateId',
  'musicTrack',
  'imageUrl',
  'imageStoragePath',
  'imageUrls',
  'imageStoragePaths',
  'imageCaptions',
  'createdAt',
];

function isNonEmptyFirebaseImageUrl(url: unknown): boolean {
  return (
    typeof url === 'string' &&
    url.length > 0 &&
    url.length <= 1000 &&
    (url.startsWith('https://firebasestorage.googleapis.com/') ||
      url.startsWith('https://storage.googleapis.com/'))
  );
}

function isNonEmptyStoragePath(path: unknown, cardId: string): boolean {
  if (typeof path !== 'string' || path.length === 0 || path.length > 260) return false;
  const re = new RegExp(`^cards/${cardId}/[a-zA-Z0-9_\\-]+\\.(jpg|jpeg|png|webp)$`);
  return re.test(path);
}

export function evaluateCardCreate(cardId: string, data: Record<string, unknown>, isServerTime: boolean): boolean {
  if (!VALID_ID.test(cardId)) return false;
  const keys = Object.keys(data);
  if (keys.length !== REQUIRED_KEYS.length) return false;
  if (!REQUIRED_KEYS.every((k) => Object.prototype.hasOwnProperty.call(data, k))) return false;
  if (data.id !== cardId) return false;
  if (typeof data.senderName !== 'string' || data.senderName.length < 1 || data.senderName.length > 80) return false;
  if (typeof data.recipientName !== 'string' || data.recipientName.length < 1 || data.recipientName.length > 80) return false;
  if (typeof data.title !== 'string' || data.title.length > 100) return false;
  if (typeof data.message !== 'string' || data.message.length < 1 || data.message.length > 1500) return false;
  if (!VALID_TEMPLATES.has(String(data.templateId))) return false;
  if (!VALID_MUSIC.has(String(data.musicTrack))) return false;
  if (!Array.isArray(data.imageUrls) || data.imageUrls.length > MAX_IMAGES) return false;
  if (!Array.isArray(data.imageStoragePaths) || data.imageStoragePaths.length > MAX_IMAGES) return false;
  if (!Array.isArray(data.imageCaptions) || data.imageCaptions.length > MAX_IMAGES) return false;
  if (data.imageUrls.length !== data.imageStoragePaths.length) return false;
  if (data.imageUrls.length !== data.imageCaptions.length) return false;
  if (!data.imageUrls.every((u) => isNonEmptyFirebaseImageUrl(u))) return false;
  if (!data.imageStoragePaths.every((p) => isNonEmptyStoragePath(p, cardId))) return false;
  if (!data.imageCaptions.every((c) => typeof c === 'string' && c.length <= MAX_CAPTION_LEN)) return false;

  if (data.imageUrls.length === 0) {
    if (data.imageUrl !== '' || data.imageStoragePath !== '') return false;
  } else {
    if (data.imageUrl !== data.imageUrls[0]) return false;
    if (data.imageStoragePath !== data.imageStoragePaths[0]) return false;
  }
  if (!isServerTime) return false;
  return true;
}

export function evaluateHeartsUpdate(existingCount: number, incomingCount: unknown, isServerTime: boolean, extraKeys = false): boolean {
  if (extraKeys || !isServerTime) return false;
  if (typeof incomingCount !== 'number' || !Number.isInteger(incomingCount)) return false;
  if (incomingCount < 1 || incomingCount > 999999) return false;
  return incomingCount === existingCount + 1;
}

const baseId = 'NoelCard_2026_AbCdEf';
const validNoPhoto: Record<string, unknown> = {
  id: baseId,
  senderName: 'Minh Anh',
  recipientName: 'Lan Hương',
  title: 'Giáng Sinh An Lành',
  message: 'Chúc em một mùa Noel ấm áp bên ánh đèn vàng và người thương.',
  templateId: 'royal-crimson',
  musicTrack: 'we-wish',
  imageUrl: '',
  imageStoragePath: '',
  imageUrls: [],
  imageStoragePaths: [],
  imageCaptions: [],
  createdAt: 'SERVER_TIMESTAMP',
};

const u1 = 'https://firebasestorage.googleapis.com/v0/b/b/o/p1.jpg';
const u2 = 'https://firebasestorage.googleapis.com/v0/b/b/o/p2.jpg';
const p1 = `cards/${baseId}/photo-1.jpg`;
const p2 = `cards/${baseId}/photo-2.jpg`;

const tests: Array<{ name: string; pass: boolean }> = [
  { name: 'Valid card without photo allowed', pass: evaluateCardCreate(baseId, validNoPhoto, true) === true },
  {
    name: 'Valid multi-photo card with captions allowed',
    pass:
      evaluateCardCreate(
        baseId,
        {
          ...validNoPhoto,
          imageUrl: u1,
          imageStoragePath: p1,
          imageUrls: [u1, u2],
          imageStoragePaths: [p1, p2],
          imageCaptions: ['Đêm Noel đầu tiên', ''],
        },
        true
      ) === true,
  },
  {
    name: 'Caption length > 120 rejected',
    pass:
      evaluateCardCreate(
        baseId,
        {
          ...validNoPhoto,
          imageUrl: u1,
          imageStoragePath: p1,
          imageUrls: [u1],
          imageStoragePaths: [p1],
          imageCaptions: ['x'.repeat(121)],
        },
        true
      ) === false,
  },
  {
    name: 'Caption list length mismatch rejected',
    pass:
      evaluateCardCreate(
        baseId,
        {
          ...validNoPhoto,
          imageUrl: u1,
          imageStoragePath: p1,
          imageUrls: [u1, u2],
          imageStoragePaths: [p1, p2],
          imageCaptions: ['Chỉ có 1 chú thích'],
        },
        true
      ) === false,
  },
  {
    name: 'Exceeding max 6 photos rejected',
    pass:
      evaluateCardCreate(
        baseId,
        {
          ...validNoPhoto,
          imageUrl: u1,
          imageStoragePath: p1,
          imageUrls: Array(7).fill(u1),
          imageStoragePaths: Array(7).fill(p1),
          imageCaptions: Array(7).fill(''),
        },
        true
      ) === false,
  },
  { name: 'Shadow field rejected', pass: evaluateCardCreate(baseId, { ...validNoPhoto, isAdmin: true }, true) === false },
  { name: 'Client-spoofed timestamp rejected', pass: evaluateCardCreate(baseId, validNoPhoto, false) === false },
  { name: 'Hearts increment +1 allowed', pass: evaluateHeartsUpdate(3, 4, true, false) === true },
  { name: 'Hearts jump +10 rejected', pass: evaluateHeartsUpdate(3, 13, true, false) === false },
  { name: 'Hearts decrement rejected', pass: evaluateHeartsUpdate(3, 2, true, false) === false },
  { name: 'Hearts extra shadow field rejected', pass: evaluateHeartsUpdate(3, 4, true, true) === false },
  { name: 'Hearts spoofed timestamp rejected', pass: evaluateHeartsUpdate(3, 4, false, false) === false },
];

const failed = tests.filter((t) => !t.pass);
if (failed.length > 0) {
  console.error('Security spec tests failed:', failed.map((f) => f.name));
  process.exit(1);
}
console.log(`All ${tests.length} captions & hearts security invariant checks passed.`);

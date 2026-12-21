/**
 * Kiểm tra các bất biến bảo mật và bộ "Dirty Dozen" cho schema ChristmasCard.
 * Đồng bộ trực tiếp với `firebase-blueprint.json` và `firestore.rules`.
 */

const VALID_ID = /^[a-zA-Z0-9_-]{12,64}$/;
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
  'createdAt',
];

function isValidImageUrl(url: unknown): boolean {
  return (
    typeof url === 'string' &&
    url.length <= 1000 &&
    (url === '' ||
      url.startsWith('https://firebasestorage.googleapis.com/') ||
      url.startsWith('https://storage.googleapis.com/'))
  );
}

function isValidStoragePath(path: unknown, cardId: string): boolean {
  if (typeof path !== 'string' || path.length > 260) return false;
  if (path === '') return true;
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
  if (!isValidImageUrl(data.imageUrl)) return false;
  if (!isValidStoragePath(data.imageStoragePath, cardId)) return false;
  const bothEmpty = data.imageUrl === '' && data.imageStoragePath === '';
  const bothSet = data.imageUrl !== '' && data.imageStoragePath !== '';
  if (!bothEmpty && !bothSet) return false;
  if (!isServerTime) return false;
  return true;
}

const baseId = 'NoelCard_2026_AbCdEf';
const validPayload: Record<string, unknown> = {
  id: baseId,
  senderName: 'Minh Anh',
  recipientName: 'Lan Hương',
  title: 'Giáng Sinh An Lành',
  message: 'Chúc em một mùa Noel ấm áp bên ánh đèn vàng và người thương.',
  templateId: 'royal-crimson',
  musicTrack: 'we-wish',
  imageUrl: '',
  imageStoragePath: '',
  createdAt: 'SERVER_TIMESTAMP',
};

const tests: Array<{ name: string; pass: boolean }> = [
  { name: 'Valid card without photo allowed', pass: evaluateCardCreate(baseId, validPayload, true) === true },
  { name: '1. Shadow field rejected', pass: evaluateCardCreate(baseId, { ...validPayload, isAdmin: true }, true) === false },
  { name: '2. Missing required field rejected', pass: evaluateCardCreate(baseId, { ...validPayload, message: undefined as unknown }, true) === false },
  { name: '3. Poisoned ID rejected', pass: evaluateCardCreate('../../secret', { ...validPayload, id: '../../secret' }, true) === false },
  { name: '4. ID mismatch rejected', pass: evaluateCardCreate(baseId, { ...validPayload, id: 'OtherCard_2026_XyZ123' }, true) === false },
  { name: '5. Oversized message rejected', pass: evaluateCardCreate(baseId, { ...validPayload, message: 'a'.repeat(1501) }, true) === false },
  { name: '6. Invalid template enum rejected', pass: evaluateCardCreate(baseId, { ...validPayload, templateId: 'malicious' }, true) === false },
  { name: '7. Invalid music enum rejected', pass: evaluateCardCreate(baseId, { ...validPayload, musicTrack: 'http://evil/x.mp3' }, true) === false },
  { name: '8. javascript: imageUrl rejected', pass: evaluateCardCreate(baseId, { ...validPayload, imageUrl: 'javascript:alert(1)', imageStoragePath: `cards/${baseId}/a.jpg` }, true) === false },
  { name: '9. External image tracker URL rejected', pass: evaluateCardCreate(baseId, { ...validPayload, imageUrl: 'https://tracker.evil/p.png', imageStoragePath: `cards/${baseId}/p.png` }, true) === false },
  { name: '10. Cross-card storage path rejected', pass: evaluateCardCreate(baseId, { ...validPayload, imageUrl: 'https://firebasestorage.googleapis.com/v0/b/b/o/x', imageStoragePath: 'cards/OTHERCARD12345/p.jpg' }, true) === false },
  { name: '11. Client-spoofed timestamp rejected', pass: evaluateCardCreate(baseId, validPayload, false) === false },
];

const failed = tests.filter((t) => !t.pass);
if (failed.length > 0) {
  console.error('Security spec tests failed:', failed.map((f) => f.name));
  process.exit(1);
}
console.log(`All ${tests.length} security invariant checks passed.`);

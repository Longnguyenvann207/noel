/**
 * Helper cấu hình đường dẫn tương đối cho GitHub Pages.
 * Tự động lấy thư mục hiện tại làm BASE_URL để hoạt động chính xác cả ở:
 * - https://USERNAME.github.io/REPOSITORY/
 * - http://localhost:3000/
 * - domain riêng không cần cấu hình tay
 */

export const CARD_ID_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_CARD_IMAGES = 6;
export const MAX_CAPTION_LENGTH = 120;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Trả về BASE_URL kết thúc bằng dấu '/' (không chứa tên file HTML hay query string).
 */
export function getBaseUrl() {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  const path = url.pathname;
  const lastSlash = path.lastIndexOf('/');
  const dir = lastSlash >= 0 ? path.slice(0, lastSlash + 1) : '/';
  return `${url.origin}${dir}`;
}

export function buildCardUrl(cardId) {
  return `${getBaseUrl()}card.html?id=${encodeURIComponent(cardId)}`;
}

export function buildShareUrl(cardId) {
  return `${getBaseUrl()}share.html?id=${encodeURIComponent(cardId)}`;
}

/**
 * Sinh ID ngẫu nhiên an toàn bằng Web Crypto API (20 ký tự [A-Za-z0-9_-]).
 */
export function generateCardId(length = 20) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789_-';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name) || '';
}

export function isValidCardId(id) {
  return typeof id === 'string' && CARD_ID_REGEX.test(id);
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatVietnameseDate(dateValue) {
  if (!dateValue) return '';
  let date = dateValue;
  if (typeof dateValue.toDate === 'function') {
    date = dateValue.toDate();
  } else if (!(dateValue instanceof Date)) {
    date = new Date(dateValue);
  }
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

let toastTimer = null;

export function showToast(message) {
  let el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, 3000);
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Không thể sao chép tự động trên trình duyệt này.');
  }
  return true;
}

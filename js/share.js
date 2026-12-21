/**
 * Logic cho trang chia sẻ link & tải QR PNG (share.html?id=CARD_ID).
 */
import { initSnowfall, initFairyLights } from './snow.js';
import {
  getQueryParam,
  isValidCardId,
  buildCardUrl,
  formatVietnameseDate,
  copyToClipboard,
  showToast,
} from './config.js';
import { getTemplateById, getMusicLabel, getCardPhotos } from './templates.js';
import { renderQrToCanvas, downloadQrPng } from './qr.js';
import { getCardById, testConnection } from './firebase-service.js';

initFairyLights();
initSnowfall(24);
testConnection();

const loadingState = document.getElementById('share-loading');
const errorState = document.getElementById('share-error');
const errorMessageEl = document.getElementById('share-error-msg');
const contentEl = document.getElementById('share-content');

const qrCanvas = document.getElementById('qr-canvas');
const downloadQrBtn = document.getElementById('download-qr-btn');
const shareNativeBtn = document.getElementById('share-native-btn');
const shareLinkInput = document.getElementById('share-link-input');
const copyLinkBtn = document.getElementById('copy-link-btn');
const openCardLink = document.getElementById('open-card-link');

const shareZaloBtn = document.getElementById('share-zalo-btn');
const shareFacebookBtn = document.getElementById('share-facebook-btn');
const shareMessengerBtn = document.getElementById('share-messenger-btn');

const summaryRecipient = document.getElementById('summary-recipient');
const summarySender = document.getElementById('summary-sender');
const summaryTemplate = document.getElementById('summary-template');
const summaryMusic = document.getElementById('summary-music');
const summaryCreated = document.getElementById('summary-created');
const summaryId = document.getElementById('summary-id');
const summaryPhotos = document.getElementById('summary-photos');
const cloneCardLink = document.getElementById('clone-card-link');

function showError(message) {
  loadingState.classList.add('is-hidden');
  contentEl.classList.add('is-hidden');
  errorMessageEl.textContent = message;
  errorState.classList.remove('is-hidden');
}

async function init() {
  const cardId = getQueryParam('id').trim();
  if (!isValidCardId(cardId)) {
    showError('Không tìm thấy mã thiệp hợp lệ trên đường dẫn. Vui lòng tạo thiệp mới.');
    return;
  }

  let card = null;
  try {
    card = await getCardById(cardId);
  } catch (error) {
    console.error('Load share card failed:', error);
    showError('Không thể tải dữ liệu thiệp từ Firebase. Vui lòng kiểm tra kết nối và thử lại.');
    return;
  }

  if (!card) {
    showError('Thiệp này chưa tồn tại hoặc mã thiệp không đúng.');
    return;
  }

  const cardUrl = buildCardUrl(cardId);
  const template = getTemplateById(card.templateId);
  const photoCount = getCardPhotos(card).length;

  // Fill summary
  summaryRecipient.textContent = card.recipientName;
  summarySender.textContent = card.senderName;
  summaryTemplate.textContent = template.name;
  summaryMusic.textContent = getMusicLabel(card.musicTrack);
  summaryCreated.textContent = formatVietnameseDate(card.createdAt) || 'Vừa tạo xong';
  summaryId.textContent = cardId;
  if (summaryPhotos) {
    summaryPhotos.textContent = photoCount > 0 ? `${photoCount} ảnh kỷ niệm` : 'Không kèm ảnh';
  }

  shareLinkInput.value = cardUrl;
  openCardLink.href = `./card.html?id=${encodeURIComponent(cardId)}`;
  if (cloneCardLink) {
    cloneCardLink.href = `./create.html?clone=${encodeURIComponent(cardId)}`;
  }

  // Generate QR code
  renderQrToCanvas(qrCanvas, cardUrl, {
    size: 260,
    margin: 3,
    darkColor: '#12261e',
    lightColor: '#fdf9f0',
  });

  // Download QR PNG
  downloadQrBtn.addEventListener('click', () => {
    downloadQrPng(cardUrl, {
      cardId,
      title: card.title || template.sampleTitle,
      recipientName: card.recipientName,
      senderName: card.senderName,
    });
    showToast('Đã tải ảnh mã QR PNG về máy.');
  });

  // Native Web Share API if available
  if (navigator.share) {
    shareNativeBtn.classList.remove('is-hidden');
    shareNativeBtn.addEventListener('click', async () => {
      try {
        await navigator.share({
          title: card.title || 'Thiệp Giáng Sinh dành tặng bạn',
          text: `${card.senderName} gửi tặng ${card.recipientName} một tấm thiệp Giáng Sinh ấm áp.`,
          url: cardUrl,
        });
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          showToast('Bạn có thể sao chép link hoặc chia sẻ bằng các nút bên dưới.');
        }
      }
    });
  }

  // Copy link
  copyLinkBtn.addEventListener('click', async () => {
    try {
      await copyToClipboard(cardUrl);
      showToast('Đã sao chép đường dẫn thiệp.');
      const originalText = copyLinkBtn.textContent;
      copyLinkBtn.textContent = 'Đã sao chép';
      window.setTimeout(() => {
        copyLinkBtn.textContent = originalText;
      }, 2200);
    } catch {
      shareLinkInput.select();
      showToast('Hãy nhấn Ctrl+C để sao chép đường dẫn.');
    }
  });

  // Social share links (real share URLs + helpful clipboard copy)
  shareFacebookBtn.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cardUrl)}`;
  shareZaloBtn.href = `https://zalo.me/share?url=${encodeURIComponent(cardUrl)}`;
  shareZaloBtn.addEventListener('click', () => {
    copyToClipboard(cardUrl).catch(() => {});
    showToast('Đang mở Zalo — link thiệp cũng đã được sao chép sẵn.');
  });

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  shareMessengerBtn.href = isMobile
    ? `fb-messenger://share/?link=${encodeURIComponent(cardUrl)}`
    : 'https://www.messenger.com/';
  shareMessengerBtn.addEventListener('click', () => {
    copyToClipboard(cardUrl).catch(() => {});
    showToast('Link thiệp đã được sao chép — hãy dán vào cuộc trò chuyện Messenger.');
  });

  loadingState.classList.add('is-hidden');
  errorState.classList.add('is-hidden');
  contentEl.classList.remove('is-hidden');
}

init();

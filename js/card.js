/**
 * Logic cho trang người nhận mở thiệp Giáng Sinh (card.html?id=CARD_ID).
 * 1. Đọc tham số id từ URL
 * 2. Lấy thông tin thiệp từ Firebase Firestore
 * 3. Tải ảnh từ Firebase Storage URL (nếu có)
 * 4. Chạy hiệu ứng mở phong bì sáp vàng & giai điệu Noel
 */
import { initSnowfall, initFairyLights, createSparkleLayer, triggerHeartSnowBurst } from './snow.js';
import {
  getQueryParam,
  isValidCardId,
  formatVietnameseDate,
  copyToClipboard,
  showToast,
  buildCardUrl,
} from './config.js';
import { renderGreetingCard } from './templates.js';
import { MusicBoxPlayer } from './audio.js';
import { getCardById, getHeartCount, incrementHeartCount, testConnection } from './firebase-service.js';

initFairyLights();
initSnowfall(34);
testConnection();

const musicPlayer = new MusicBoxPlayer();

const loadingState = document.getElementById('card-loading');
const errorState = document.getElementById('card-error');
const errorMessageEl = document.getElementById('card-error-msg');
const envelopeStage = document.getElementById('envelope-stage');
const envelopeBtn = document.getElementById('open-envelope-btn');
const envelopeRecipient = document.getElementById('envelope-recipient');
const envelopeSender = document.getElementById('envelope-sender');
const revealedStage = document.getElementById('revealed-stage');
const revealedCardWrap = document.getElementById('revealed-card-wrap');
const cardCreatedDate = document.getElementById('card-created-date');
const sendHeartBtn = document.getElementById('send-heart-btn');
const toggleMusicBtn = document.getElementById('toggle-music-btn');
const toggleSlideshowBtn = document.getElementById('toggle-slideshow-btn');
const replayEnvelopeBtn = document.getElementById('replay-envelope-btn');
const copyCardLinkBtn = document.getElementById('copy-card-link-btn');
const cloneCardLink = document.getElementById('clone-card-link');

let currentCard = null;
let slideshowController = null;
let resumeOnVisible = false;
let heartCount = 0;
let heartSyncInFlight = false;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function renderHeartLabel() {
  if (!sendHeartBtn) return;
  sendHeartBtn.textContent = heartCount > 0 ? `♥ Thả tim · ${heartCount}` : '♥ Thả tim';
}

function showError(message) {
  loadingState.classList.add('is-hidden');
  envelopeStage.classList.add('is-hidden');
  revealedStage.classList.add('is-hidden');
  errorMessageEl.textContent = message;
  errorState.classList.remove('is-hidden');
}

function updateMusicButton() {
  if (!currentCard || currentCard.musicTrack === 'none') {
    toggleMusicBtn.classList.add('is-hidden');
    return;
  }
  toggleMusicBtn.classList.remove('is-hidden');
  toggleMusicBtn.textContent = musicPlayer.isPlaying() ? 'Tắt nhạc Noel' : 'Bật nhạc Noel';
}

function updateSlideshowButton(playing) {
  if (!slideshowController || !toggleSlideshowBtn) {
    toggleSlideshowBtn?.classList.add('is-hidden');
    return;
  }
  toggleSlideshowBtn.classList.remove('is-hidden');
  toggleSlideshowBtn.textContent = playing ? 'Tạm dừng ảnh' : 'Phát trình chiếu';
}

function revealCard() {
  if (!currentCard) return;
  envelopeBtn.classList.add('is-opening');

  if (currentCard.musicTrack && currentCard.musicTrack !== 'none') {
    musicPlayer.start(currentCard.musicTrack);
  }
  updateMusicButton();

  window.setTimeout(() => {
    envelopeStage.classList.add('is-hidden');
    revealedStage.classList.remove('is-hidden');
    window.requestAnimationFrame(() => {
      revealedStage.classList.add('is-visible');
      if (slideshowController && !prefersReducedMotion) {
        slideshowController.play();
      } else {
        updateSlideshowButton(false);
      }
    });
  }, 560);
}

function replayEnvelope() {
  if (slideshowController) {
    slideshowController.pause();
  }
  revealedStage.classList.remove('is-visible');
  window.setTimeout(() => {
    revealedStage.classList.add('is-hidden');
    envelopeBtn.classList.remove('is-opening');
    envelopeStage.classList.remove('is-hidden');
  }, 240);
}

async function init() {
  const cardId = getQueryParam('id').trim();
  if (!isValidCardId(cardId)) {
    showError('Đường dẫn thiệp thiếu hoặc sai mã ID. Hãy kiểm tra lại link người gửi chia sẻ cho bạn.');
    return;
  }

  let card = null;
  try {
    card = await getCardById(cardId);
  } catch (error) {
    console.error('Fetch card failed:', error);
    showError('Không thể kết nối Firebase để mở thiệp. Vui lòng thử tải lại trang sau giây lát.');
    return;
  }

  if (!card) {
    showError('Không tìm thấy tấm thiệp này trên hệ thống. Có thể đường dẫn đã bị nhập sai.');
    return;
  }

  currentCard = card;
  document.title = `${card.title || 'Giáng Sinh An Lành'} — Gửi ${card.recipientName} · Noël D’Or`;

  envelopeRecipient.textContent = `Gửi tặng ${card.recipientName}`;
  envelopeSender.textContent = `Từ ${card.senderName}`;
  envelopeBtn.appendChild(createSparkleLayer(10));

  slideshowController = renderGreetingCard(revealedCardWrap, card, {
    enableLightbox: true,
    slideDuration: 4200,
    onSlideshowStateChange: updateSlideshowButton,
  });
  updateSlideshowButton(false);

  if (cloneCardLink) {
    cloneCardLink.href = `./create.html?clone=${encodeURIComponent(cardId)}`;
  }

  const formattedDate = formatVietnameseDate(card.createdAt);
  if (formattedDate) {
    cardCreatedDate.textContent = `Gửi ngày ${formattedDate}`;
  }

  // Load persisted heart count in background
  getHeartCount(cardId)
    .then((count) => {
      heartCount = count;
      renderHeartLabel();
    })
    .catch(() => {});

  envelopeBtn.addEventListener('click', revealCard);

  if (sendHeartBtn) {
    sendHeartBtn.addEventListener('click', async () => {
      triggerHeartSnowBurst(sendHeartBtn);
      sendHeartBtn.classList.remove('is-pulsing');
      void sendHeartBtn.offsetWidth;
      sendHeartBtn.classList.add('is-pulsing');

      heartCount += 1;
      renderHeartLabel();

      if (heartSyncInFlight) return;
      heartSyncInFlight = true;
      try {
        const persisted = await incrementHeartCount(cardId);
        if (persisted > heartCount) {
          heartCount = persisted;
          renderHeartLabel();
        }
      } catch (err) {
        console.error('Heart increment error:', err);
      } finally {
        heartSyncInFlight = false;
      }
    });
  }

  toggleMusicBtn.addEventListener('click', () => {
    if (musicPlayer.isPlaying()) {
      musicPlayer.stop();
    } else if (currentCard.musicTrack && currentCard.musicTrack !== 'none') {
      musicPlayer.start(currentCard.musicTrack);
    }
    updateMusicButton();
  });

  if (toggleSlideshowBtn) {
    toggleSlideshowBtn.addEventListener('click', () => {
      if (slideshowController) slideshowController.toggle();
    });
  }

  replayEnvelopeBtn.addEventListener('click', replayEnvelope);

  copyCardLinkBtn.addEventListener('click', async () => {
    try {
      await copyToClipboard(buildCardUrl(cardId));
      showToast('Đã sao chép link thiệp.');
    } catch {
      showToast('Không thể sao chép tự động.');
    }
  });

  // Keyboard arrow navigation for photos when card is open and lightbox is closed
  document.addEventListener('keydown', (e) => {
    if (!slideshowController || revealedStage.classList.contains('is-hidden')) return;
    if (document.querySelector('.lightbox')) return;
    if (e.key === 'ArrowLeft') slideshowController.prev();
    if (e.key === 'ArrowRight') slideshowController.next();
  });

  loadingState.classList.add('is-hidden');
  envelopeStage.classList.remove('is-hidden');
}

document.addEventListener('visibilitychange', () => {
  if (!slideshowController) return;
  if (document.hidden) {
    resumeOnVisible = slideshowController.isPlaying();
    if (resumeOnVisible) slideshowController.pause(false);
  } else if (resumeOnVisible && !revealedStage.classList.contains('is-hidden')) {
    resumeOnVisible = false;
    slideshowController.play();
  }
});

window.addEventListener('pagehide', () => {
  musicPlayer.stop();
  slideshowController?.destroy();
});

init();

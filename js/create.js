/**
 * Logic cho trang tạo & chỉnh sửa thiệp Giáng Sinh (create.html).
 * Quy trình: Chọn mẫu -> Nhập lời chúc -> Tải ảnh (tùy chọn) -> Xem trước -> Lưu Firebase -> Chuyển share.html?id=...
 */
import { initSnowfall, initFairyLights } from './snow.js';
import {
  CARD_TEMPLATES,
  WISH_PRESETS,
  MUSIC_TRACKS,
  renderGreetingCard,
} from './templates.js';
import {
  generateCardId,
  getQueryParam,
  formatFileSize,
  showToast,
} from './config.js';
import { MusicBoxPlayer } from './audio.js';
import {
  testConnection,
  validateImageFile,
  uploadCardImage,
  saveCardToFirestore,
} from './firebase-service.js';

initFairyLights();
initSnowfall(22);
testConnection();

const musicPlayer = new MusicBoxPlayer();

const state = {
  templateId: CARD_TEMPLATES[0].id,
  senderName: '',
  recipientName: '',
  title: 'Giáng Sinh An Lành',
  message: '',
  musicTrack: 'we-wish',
  selectedFile: null,
  previewObjectUrl: '',
  isSubmitting: false,
};

// Apply ?template=... from URL if present
const initialTemplate = getQueryParam('template');
if (CARD_TEMPLATES.some((t) => t.id === initialTemplate)) {
  state.templateId = initialTemplate;
}

// DOM refs
const form = document.getElementById('card-form');
const senderInput = document.getElementById('sender-name');
const recipientInput = document.getElementById('recipient-name');
const titleInput = document.getElementById('card-title');
const messageInput = document.getElementById('card-message');
const musicSelect = document.getElementById('music-track');
const previewMusicBtn = document.getElementById('preview-music-btn');
const templatePicker = document.getElementById('template-picker');
const wishPresetsEl = document.getElementById('wish-presets');
const photoInput = document.getElementById('photo-input');
const photoDropzone = document.getElementById('photo-dropzone');
const photoSelectedBox = document.getElementById('photo-selected');
const photoThumb = document.getElementById('photo-thumb');
const photoName = document.getElementById('photo-name');
const photoSize = document.getElementById('photo-size');
const removePhotoBtn = document.getElementById('remove-photo-btn');
const photoErrorEl = document.getElementById('photo-error');
const livePreviewEl = document.getElementById('live-preview');
const submitBtn = document.getElementById('submit-card-btn');
const progressWrap = document.getElementById('upload-progress');
const progressFill = document.getElementById('progress-fill');
const statusBox = document.getElementById('form-status');
const messageCounter = document.getElementById('message-counter');
const senderCounter = document.getElementById('sender-counter');
const recipientCounter = document.getElementById('recipient-counter');
const titleCounter = document.getElementById('title-counter');
const resetBtn = document.getElementById('reset-preview-btn');

function setStatus(message, type = 'info', extraNode = null) {
  if (!statusBox) return;
  statusBox.className = `notice ${type === 'error' ? 'notice-error' : type === 'success' ? 'notice-success' : type === 'warning' ? 'notice-warning' : ''}`;
  statusBox.textContent = message;
  if (extraNode) {
    statusBox.appendChild(extraNode);
  }
  statusBox.classList.remove('is-hidden');
}

function clearStatus() {
  if (!statusBox) return;
  statusBox.classList.add('is-hidden');
  statusBox.replaceChildren();
}

function setProgress(percent) {
  if (!progressWrap || !progressFill) return;
  if (percent <= 0) {
    progressWrap.classList.add('is-hidden');
    progressFill.style.width = '0%';
    return;
  }
  progressWrap.classList.remove('is-hidden');
  progressFill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
}

function updateCounters() {
  if (senderCounter) senderCounter.textContent = `${state.senderName.length}/80`;
  if (recipientCounter) recipientCounter.textContent = `${state.recipientName.length}/80`;
  if (titleCounter) titleCounter.textContent = `${state.title.length}/100`;
  if (messageCounter) messageCounter.textContent = `${state.message.length}/1500`;
}

function updatePreview() {
  renderGreetingCard(livePreviewEl, {
    templateId: state.templateId,
    senderName: state.senderName,
    recipientName: state.recipientName,
    title: state.title,
    message: state.message,
    imageUrl: state.previewObjectUrl,
  });
  updateCounters();
}

function renderTemplatePicker() {
  if (!templatePicker) return;
  const fragment = document.createDocumentFragment();
  CARD_TEMPLATES.forEach((tpl) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `template-option${tpl.id === state.templateId ? ' is-selected' : ''}`;
    btn.dataset.templateId = tpl.id;
    btn.setAttribute('aria-pressed', String(tpl.id === state.templateId));

    const img = document.createElement('img');
    img.className = 'template-option__img';
    img.src = tpl.image;
    img.alt = tpl.name;
    img.referrerPolicy = 'no-referrer';

    const label = document.createElement('span');
    label.className = 'template-option__label';
    label.textContent = tpl.shortName;

    btn.append(img, label);
    btn.addEventListener('click', () => {
      state.templateId = tpl.id;
      templatePicker.querySelectorAll('.template-option').forEach((el) => {
        const active = el.dataset.templateId === state.templateId;
        el.classList.toggle('is-selected', active);
        el.setAttribute('aria-pressed', String(active));
      });
      updatePreview();
    });
    fragment.appendChild(btn);
  });
  templatePicker.replaceChildren(fragment);
}

function renderWishPresets() {
  if (!wishPresetsEl) return;
  const fragment = document.createDocumentFragment();
  WISH_PRESETS.forEach((preset) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      state.title = preset.title;
      state.message = preset.message;
      titleInput.value = preset.title;
      messageInput.value = preset.message;
      updatePreview();
      showToast(`Đã chèn gợi ý lời chúc "${preset.label}".`);
    });
    fragment.appendChild(btn);
  });
  wishPresetsEl.replaceChildren(fragment);
}

function renderMusicOptions() {
  if (!musicSelect) return;
  const fragment = document.createDocumentFragment();
  MUSIC_TRACKS.forEach((track) => {
    const opt = document.createElement('option');
    opt.value = track.id;
    opt.textContent = track.label;
    if (track.id === state.musicTrack) opt.selected = true;
    fragment.appendChild(opt);
  });
  musicSelect.replaceChildren(fragment);
}

function clearPhoto() {
  if (state.previewObjectUrl) {
    URL.revokeObjectURL(state.previewObjectUrl);
    state.previewObjectUrl = '';
  }
  state.selectedFile = null;
  if (photoInput) photoInput.value = '';
  photoSelectedBox.classList.add('is-hidden');
  photoDropzone.classList.remove('is-hidden');
  photoErrorEl.classList.add('is-hidden');
  updatePreview();
}

function handleSelectedFile(file) {
  if (!file) return;
  photoErrorEl.classList.add('is-hidden');

  const check = validateImageFile(file);
  if (!check.valid) {
    photoErrorEl.textContent = check.message;
    photoErrorEl.classList.remove('is-hidden');
    if (photoInput) photoInput.value = '';
    return;
  }

  if (state.previewObjectUrl) {
    URL.revokeObjectURL(state.previewObjectUrl);
  }
  state.selectedFile = file;
  state.previewObjectUrl = URL.createObjectURL(file);

  photoThumb.src = state.previewObjectUrl;
  photoName.textContent = file.name;
  photoSize.textContent = formatFileSize(file.size);
  photoDropzone.classList.add('is-hidden');
  photoSelectedBox.classList.remove('is-hidden');
  updatePreview();
}

function setSubmitting(loading, labelText) {
  state.isSubmitting = loading;
  submitBtn.disabled = loading;
  if (loading) {
    submitBtn.replaceChildren();
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = labelText || 'Đang lưu thiệp...';
    submitBtn.append(spinner, txt);
  } else {
    submitBtn.textContent = 'Lưu thiệp & tạo mã QR';
  }
}

async function performSave({ skipPhoto = false } = {}) {
  if (state.isSubmitting) return;
  clearStatus();

  const senderName = state.senderName.trim();
  const recipientName = state.recipientName.trim();
  const title = state.title.trim();
  const message = state.message.trim();

  if (!senderName) {
    setStatus('Vui lòng nhập tên người gửi trước khi lưu thiệp.', 'error');
    senderInput.focus();
    return;
  }
  if (!recipientName) {
    setStatus('Vui lòng nhập tên người nhận trước khi lưu thiệp.', 'error');
    recipientInput.focus();
    return;
  }
  if (!message) {
    setStatus('Vui lòng viết lời chúc Giáng Sinh cho người nhận.', 'error');
    messageInput.focus();
    return;
  }

  const cardId = generateCardId(20);
  let imageUrl = '';
  let imageStoragePath = '';

  try {
    setSubmitting(true, state.selectedFile && !skipPhoto ? 'Đang tải ảnh lên Firebase...' : 'Đang lưu thiệp lên Firebase...');
    setProgress(state.selectedFile && !skipPhoto ? 25 : 55);

    if (state.selectedFile && !skipPhoto) {
      try {
        const uploaded = await uploadCardImage(cardId, state.selectedFile);
        imageUrl = uploaded.imageUrl;
        imageStoragePath = uploaded.imageStoragePath;
        setProgress(70);
      } catch (storageError) {
        console.error('Firebase Storage Upload Error:', storageError);
        setProgress(0);
        setSubmitting(false);

        const actions = document.createElement('div');
        actions.className = 'storage-fallback-actions';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn btn-secondary btn-sm';
        retryBtn.textContent = 'Thử tải ảnh lại';
        retryBtn.addEventListener('click', () => performSave({ skipPhoto: false }));

        const continueBtn = document.createElement('button');
        continueBtn.type = 'button';
        continueBtn.className = 'btn btn-primary btn-sm';
        continueBtn.textContent = 'Lưu thiệp không kèm ảnh';
        continueBtn.addEventListener('click', () => performSave({ skipPhoto: true }));

        actions.append(retryBtn, continueBtn);

        setStatus(
          'Chưa thể tải ảnh lên Firebase Storage (hãy kiểm tra bạn đã bật Storage và dán storage.rules trong Firebase Console, hoặc lưu thiệp không kèm ảnh ngay bây giờ). ',
          'warning',
          actions
        );
        return;
      }
    }

    setSubmitting(true, 'Đang lưu nội dung thiệp...');
    setProgress(85);

    await saveCardToFirestore(cardId, {
      senderName,
      recipientName,
      title,
      message,
      templateId: state.templateId,
      musicTrack: state.musicTrack,
      imageUrl,
      imageStoragePath,
    });

    setProgress(100);
    musicPlayer.stop();
    setStatus('Thiệp đã được lưu lên Firebase thành công! Đang mở trang chia sẻ...', 'success');

    window.location.href = `./share.html?id=${encodeURIComponent(cardId)}`;
  } catch (error) {
    console.error('Save card failed:', error);
    setProgress(0);
    setSubmitting(false);
    setStatus(
      'Không thể lưu thiệp lên Firebase Firestore. Vui lòng kiểm tra kết nối mạng và cấu hình firestore.rules.',
      'error'
    );
  }
}

// Wire events
senderInput.addEventListener('input', () => {
  state.senderName = senderInput.value;
  updatePreview();
});

recipientInput.addEventListener('input', () => {
  state.recipientName = recipientInput.value;
  updatePreview();
});

titleInput.value = state.title;
titleInput.addEventListener('input', () => {
  state.title = titleInput.value;
  updatePreview();
});

messageInput.addEventListener('input', () => {
  state.message = messageInput.value;
  updatePreview();
});

musicSelect.addEventListener('change', () => {
  state.musicTrack = musicSelect.value;
  if (musicPlayer.isPlaying()) {
    if (state.musicTrack === 'none') {
      musicPlayer.stop();
      previewMusicBtn.textContent = 'Nghe thử';
    } else {
      musicPlayer.start(state.musicTrack);
    }
  }
});

previewMusicBtn.addEventListener('click', () => {
  if (musicPlayer.isPlaying()) {
    musicPlayer.stop();
    previewMusicBtn.textContent = 'Nghe thử';
    return;
  }
  if (state.musicTrack === 'none') {
    showToast('Vui lòng chọn một giai điệu Giáng Sinh để nghe thử.');
    return;
  }
  const started = musicPlayer.start(state.musicTrack);
  if (started) {
    previewMusicBtn.textContent = 'Dừng nhạc';
  }
});

photoInput.addEventListener('change', () => {
  const file = photoInput.files?.[0];
  if (file) handleSelectedFile(file);
});

['dragenter', 'dragover'].forEach((evtName) => {
  photoDropzone.addEventListener(evtName, (e) => {
    e.preventDefault();
    photoDropzone.classList.add('is-dragover');
  });
});

['dragleave', 'drop'].forEach((evtName) => {
  photoDropzone.addEventListener(evtName, (e) => {
    e.preventDefault();
    photoDropzone.classList.remove('is-dragover');
  });
});

photoDropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handleSelectedFile(file);
});

removePhotoBtn.addEventListener('click', clearPhoto);

resetBtn.addEventListener('click', () => {
  state.senderName = '';
  state.recipientName = '';
  state.title = 'Giáng Sinh An Lành';
  state.message = '';
  senderInput.value = '';
  recipientInput.value = '';
  titleInput.value = state.title;
  messageInput.value = '';
  clearPhoto();
  clearStatus();
  showToast('Đã đặt lại nội dung thiệp.');
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  performSave({ skipPhoto: false });
});

window.addEventListener('pagehide', () => {
  musicPlayer.stop();
});

// Initial render
renderTemplatePicker();
renderWishPresets();
renderMusicOptions();
updatePreview();

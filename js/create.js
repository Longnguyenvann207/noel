/**
 * Logic cho trang tạo & chỉnh sửa thiệp Giáng Sinh (create.html).
 * Hỗ trợ:
 * - Tối đa 6 ảnh kỷ niệm (kéo thả nhiều ảnh, sắp xếp thứ tự, xóa từng ảnh)
 * - Chú thích ngắn dưới mỗi ảnh (tối đa 120 ký tự, cập nhật trực tiếp lên bản xem trước)
 * - Nhân bản từ thiệp có sẵn qua ?clone=CARD_ID để gửi nhanh cho nhiều người
 */
import { initSnowfall, initFairyLights } from './snow.js';
import {
  CARD_TEMPLATES,
  WISH_PRESETS,
  MUSIC_TRACKS,
  getCardPhotoItems,
  renderGreetingCard,
} from './templates.js';
import {
  MAX_CARD_IMAGES,
  MAX_CAPTION_LENGTH,
  generateCardId,
  getQueryParam,
  isValidCardId,
  formatFileSize,
  showToast,
} from './config.js';
import { MusicBoxPlayer } from './audio.js';
import {
  testConnection,
  validateImageFile,
  uploadCardImages,
  saveCardToFirestore,
  getCardById,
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
  /** @type {Array<{ id: string, file: File, previewUrl: string, caption: string }>} */
  photos: [],
  isSubmitting: false,
};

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
const photoGrid = document.getElementById('photo-grid');
const photoCounter = document.getElementById('photo-counter');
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

let previewSlideshowController = null;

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
  if (photoCounter) photoCounter.textContent = `${state.photos.length}/${MAX_CARD_IMAGES} ảnh`;
}

function updatePreview() {
  if (previewSlideshowController) {
    previewSlideshowController.destroy();
    previewSlideshowController = null;
  }
  previewSlideshowController = renderGreetingCard(
    livePreviewEl,
    {
      templateId: state.templateId,
      senderName: state.senderName,
      recipientName: state.recipientName,
      title: state.title,
      message: state.message,
      imageUrls: state.photos.map((p) => p.previewUrl),
      imageCaptions: state.photos.map((p) => p.caption),
    },
    { enableLightbox: true }
  );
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
      syncTemplateSelectionUi();
      updatePreview();
    });
    fragment.appendChild(btn);
  });
  templatePicker.replaceChildren(fragment);
}

function syncTemplateSelectionUi() {
  templatePicker?.querySelectorAll('.template-option').forEach((el) => {
    const active = el.dataset.templateId === state.templateId;
    el.classList.toggle('is-selected', active);
    el.setAttribute('aria-pressed', String(active));
  });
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

function movePhoto(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= state.photos.length) return;
  const copy = [...state.photos];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  state.photos = copy;
  renderPhotoGrid();
  updatePreview();
}

function removePhoto(index) {
  const removed = state.photos[index];
  if (removed?.previewUrl) {
    URL.revokeObjectURL(removed.previewUrl);
  }
  state.photos.splice(index, 1);
  renderPhotoGrid();
  updatePreview();
}

function clearAllPhotos() {
  state.photos.forEach((p) => {
    if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
  });
  state.photos = [];
  if (photoInput) photoInput.value = '';
  photoErrorEl.classList.add('is-hidden');
  renderPhotoGrid();
  updatePreview();
}

function renderPhotoGrid() {
  if (state.photos.length === 0) {
    photoGrid.classList.add('is-hidden');
    photoGrid.replaceChildren();
    photoDropzone.classList.remove('is-hidden');
    updateCounters();
    return;
  }

  photoDropzone.classList.add('is-hidden');
  photoGrid.classList.remove('is-hidden');

  const fragment = document.createDocumentFragment();
  state.photos.forEach((item, idx) => {
    const tile = document.createElement('div');
    tile.className = 'photo-tile';

    const media = document.createElement('div');
    media.className = 'photo-tile__media';

    const img = document.createElement('img');
    img.className = 'photo-tile__img';
    img.src = item.previewUrl;
    img.alt = item.file.name || `Ảnh ${idx + 1}`;

    const badge = document.createElement('span');
    badge.className = 'photo-tile__index';
    badge.textContent = idx === 0 ? 'Bìa' : `#${idx + 1}`;

    media.append(img, badge);

    const captionWrap = document.createElement('div');
    captionWrap.className = 'photo-tile__caption-wrap';

    const captionInput = document.createElement('input');
    captionInput.type = 'text';
    captionInput.className = 'photo-tile__caption';
    captionInput.maxLength = MAX_CAPTION_LENGTH;
    captionInput.value = item.caption || '';
    captionInput.placeholder = `Chú thích ảnh ${idx + 1}...`;
    captionInput.setAttribute('aria-label', `Chú thích cho ảnh ${idx + 1}`);
    captionInput.addEventListener('input', () => {
      item.caption = captionInput.value.slice(0, MAX_CAPTION_LENGTH);
      updatePreview();
    });

    captionWrap.appendChild(captionInput);

    const footer = document.createElement('div');
    footer.className = 'photo-tile__footer';

    const sizeEl = document.createElement('span');
    sizeEl.className = 'photo-tile__size';
    sizeEl.textContent = formatFileSize(item.file.size);

    const actions = document.createElement('div');
    actions.className = 'photo-tile__actions';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'photo-icon-btn';
    leftBtn.setAttribute('aria-label', `Di chuyển ảnh ${idx + 1} sang trái`);
    leftBtn.textContent = '‹';
    leftBtn.disabled = idx === 0;
    leftBtn.addEventListener('click', () => movePhoto(idx, -1));

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'photo-icon-btn';
    rightBtn.setAttribute('aria-label', `Di chuyển ảnh ${idx + 1} sang phải`);
    rightBtn.textContent = '›';
    rightBtn.disabled = idx === state.photos.length - 1;
    rightBtn.addEventListener('click', () => movePhoto(idx, 1));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'photo-icon-btn photo-icon-btn--danger';
    delBtn.setAttribute('aria-label', `Xóa ảnh ${idx + 1}`);
    delBtn.textContent = '×';
    delBtn.addEventListener('click', () => removePhoto(idx));

    actions.append(leftBtn, rightBtn, delBtn);
    footer.append(sizeEl, actions);

    tile.append(media, captionWrap, footer);
    fragment.appendChild(tile);
  });

  if (state.photos.length < MAX_CARD_IMAGES) {
    const addMore = document.createElement('label');
    addMore.className = 'photo-add-more';

    const moreInput = document.createElement('input');
    moreInput.type = 'file';
    moreInput.accept = 'image/jpeg,image/png,image/webp';
    moreInput.multiple = true;
    moreInput.addEventListener('change', () => {
      if (moreInput.files && moreInput.files.length > 0) {
        handleSelectedFiles(moreInput.files);
      }
      moreInput.value = '';
    });

    const plus = document.createElement('span');
    plus.style.fontSize = '22px';
    plus.style.lineHeight = '1';
    plus.textContent = '+';

    const text = document.createElement('span');
    text.textContent = `Thêm ảnh (${MAX_CARD_IMAGES - state.photos.length})`;

    addMore.append(moreInput, plus, text);
    fragment.appendChild(addMore);
  }

  photoGrid.replaceChildren(fragment);
  updateCounters();
}

function handleSelectedFiles(fileList) {
  if (!fileList || fileList.length === 0) return;
  photoErrorEl.classList.add('is-hidden');

  const files = Array.from(fileList);
  const remaining = MAX_CARD_IMAGES - state.photos.length;
  if (remaining <= 0) {
    photoErrorEl.textContent = `Mỗi thiệp chỉ hỗ trợ tối đa ${MAX_CARD_IMAGES} ảnh kỷ niệm.`;
    photoErrorEl.classList.remove('is-hidden');
    return;
  }

  const errors = [];
  let added = 0;

  for (const file of files) {
    if (added >= remaining) {
      errors.push(`Đã chọn đủ ${MAX_CARD_IMAGES} ảnh, các ảnh dư đã được bỏ qua.`);
      break;
    }
    const check = validateImageFile(file);
    if (!check.valid) {
      errors.push(`${file.name}: ${check.message}`);
      continue;
    }
    state.photos.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      caption: '',
    });
    added += 1;
  }

  if (errors.length > 0) {
    photoErrorEl.textContent = errors.join(' ');
    photoErrorEl.classList.remove('is-hidden');
  }

  if (added > 0) {
    renderPhotoGrid();
    updatePreview();
  }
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
  let imageUrls = [];
  let imageStoragePaths = [];
  let imageCaptions = [];

  try {
    const hasPhotos = state.photos.length > 0 && !skipPhoto;
    setSubmitting(
      true,
      hasPhotos ? `Đang tải ${state.photos.length} ảnh lên Firebase...` : 'Đang lưu thiệp lên Firebase...'
    );
    setProgress(hasPhotos ? 15 : 55);

    if (hasPhotos) {
      try {
        const uploaded = await uploadCardImages(
          cardId,
          state.photos.map((p) => p.file),
          (current, total) => {
            setSubmitting(true, `Đang tải ảnh ${current}/${total}...`);
            setProgress(15 + Math.round(((current - 1) / total) * 60));
          }
        );
        imageUrls = uploaded.imageUrls;
        imageStoragePaths = uploaded.imageStoragePaths;
        imageCaptions = state.photos.map((p) => (p.caption || '').trim().slice(0, MAX_CAPTION_LENGTH));
        setProgress(80);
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
    setProgress(90);

    await saveCardToFirestore(cardId, {
      senderName,
      recipientName,
      title,
      message,
      templateId: state.templateId,
      musicTrack: state.musicTrack,
      imageUrl: imageUrls[0] || '',
      imageStoragePath: imageStoragePaths[0] || '',
      imageUrls,
      imageStoragePaths,
      imageCaptions,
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

/**
 * Nhân bản nội dung từ một thiệp đã lưu (?clone=CARD_ID) để người tạo gửi nhanh cho người nhận khác.
 */
async function hydrateFromClone(cloneId) {
  if (!isValidCardId(cloneId)) return;
  setStatus('Đang tải nội dung thiệp để nhân bản...', 'info');
  try {
    const source = await getCardById(cloneId);
    if (!source) {
      setStatus('Không tìm thấy thiệp gốc để nhân bản. Bạn có thể tạo thiệp mới tại đây.', 'warning');
      return;
    }

    if (CARD_TEMPLATES.some((t) => t.id === source.templateId)) {
      state.templateId = source.templateId;
    }
    state.senderName = source.senderName || '';
    state.title = source.title || 'Giáng Sinh An Lành';
    state.message = source.message || '';
    state.musicTrack = MUSIC_TRACKS.some((m) => m.id === source.musicTrack) ? source.musicTrack : 'we-wish';

    senderInput.value = state.senderName;
    titleInput.value = state.title;
    messageInput.value = state.message;
    musicSelect.value = state.musicTrack;
    syncTemplateSelectionUi();

    const photoItems = getCardPhotoItems(source);
    let clonedPhotosCount = 0;
    let photoCloneFailed = false;

    for (let i = 0; i < Math.min(photoItems.length, MAX_CARD_IMAGES); i++) {
      try {
        const res = await fetch(photoItems[i].url, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        const type = ['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) ? blob.type : 'image/jpeg';
        const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
        const file = new File([blob], `clone-photo-${i + 1}.${ext}`, { type });
        state.photos.push({
          id: `clone-${Date.now()}-${i}`,
          file,
          previewUrl: URL.createObjectURL(file),
          caption: photoItems[i].caption || '',
        });
        clonedPhotosCount += 1;
      } catch {
        photoCloneFailed = true;
      }
    }

    renderPhotoGrid();
    updatePreview();

    if (photoItems.length > 0 && photoCloneFailed) {
      setStatus(
        `Đã sao chép lời chúc và mẫu thiệp (chép được ${clonedPhotosCount}/${photoItems.length} ảnh). Hãy nhập tên người nhận mới và tải lại ảnh còn thiếu nếu cần.`,
        'warning'
      );
    } else {
      setStatus(
        'Đã nhân bản thiệp thành công! Chỉ cần nhập tên người nhận mới rồi lưu để tạo link và mã QR riêng.',
        'success'
      );
    }
    recipientInput.focus();
  } catch (error) {
    console.error('Clone card failed:', error);
    setStatus('Không thể tải thiệp gốc để nhân bản. Vui lòng thử lại.', 'error');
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
  if (photoInput.files && photoInput.files.length > 0) {
    handleSelectedFiles(photoInput.files);
  }
  photoInput.value = '';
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
  if (e.dataTransfer?.files?.length) {
    handleSelectedFiles(e.dataTransfer.files);
  }
});

resetBtn.addEventListener('click', () => {
  state.senderName = '';
  state.recipientName = '';
  state.title = 'Giáng Sinh An Lành';
  state.message = '';
  senderInput.value = '';
  recipientInput.value = '';
  titleInput.value = state.title;
  messageInput.value = '';
  clearAllPhotos();
  clearStatus();
  showToast('Đã đặt lại nội dung thiệp.');
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  performSave({ skipPhoto: false });
});

window.addEventListener('pagehide', () => {
  musicPlayer.stop();
  previewSlideshowController?.destroy();
});

// Initial render
renderTemplatePicker();
renderWishPresets();
renderMusicOptions();
renderPhotoGrid();
updatePreview();

const cloneId = getQueryParam('clone').trim();
if (cloneId) {
  hydrateFromClone(cloneId);
}

/**
 * Danh mục mẫu thiệp Giáng Sinh, gợi ý lời chúc và hàm render thẻ thiệp đa ảnh kèm chú thích an toàn (chống XSS).
 */
import { createSparkleLayer } from './snow.js';

export const CARD_TEMPLATES = [
  {
    id: 'royal-crimson',
    name: 'Nhung Đỏ Hoàng Gia',
    shortName: 'Nhung Đỏ',
    description: 'Sắc đỏ nhung trầm ấm kết hợp nhành thông ép kim và ánh nến lung linh.',
    image: './assets/images/template-royal-crimson.jpg',
    sampleTitle: 'Giáng Sinh An Lành',
    sampleSub: 'Tình yêu sưởi ấm mùa đông',
  },
  {
    id: 'evergreen-gold',
    name: 'Thông Xanh Ánh Kim',
    shortName: 'Thông Xanh',
    description: 'Nền xanh thông sâu thẳm viền quả châu vàng cổ điển và bụi đèn dịu nhẹ.',
    image: './assets/images/template-evergreen-gold.jpg',
    sampleTitle: 'Mùa Đông Hạnh Phúc',
    sampleSub: 'Bình an bên người thương',
  },
  {
    id: 'winter-ivory',
    name: 'Đêm Tuyết Ngân Hà',
    shortName: 'Đêm Tuyết',
    description: 'Khung cảnh tuyết trắng lãng mạn điểm bông tuyết vàng champagne tinh tế.',
    image: './assets/images/template-winter-ivory.jpg',
    sampleTitle: 'Noel Ấm Áp',
    sampleSub: 'Điều ước đêm Giáng Sinh',
  },
  {
    id: 'candlelight-velvet',
    name: 'Ánh Nến Đêm Đông',
    shortName: 'Ánh Nến',
    description: 'Không khí đêm Noel thân mật bên nến thơm, dải ruy băng vàng và vòng thông.',
    image: './assets/images/template-candlelight-velvet.jpg',
    sampleTitle: 'Merry Christmas',
    sampleSub: 'Mãi luôn bên nhau',
  },
];

export const WISH_PRESETS = [
  {
    label: 'Lãng mạn',
    title: 'Giáng Sinh Của Hai Ta',
    message:
      'Giữa ánh đèn vàng và làn tuyết nhẹ, điều ấm áp nhất vẫn là có bạn đồng hành. Chúc mùa Giáng Sinh này thật dịu dàng, bình an và ngập tràn những kỷ niệm đẹp bên nhau.',
  },
  {
    label: 'Gia đình',
    title: 'Giáng Sinh An Lành',
    message:
      'Chúc cả nhà một mùa Giáng Sinh sum vầy, sức khỏe dồi dào và thật nhiều tiếng cười bên cây thông ấm áp. Mong năm mới mang đến bình an và may mắn cho mỗi ngày.',
  },
  {
    label: 'Bạn bè',
    title: 'Merry Christmas',
    message:
      'Cảm ơn bạn đã luôn ở bên trong suốt một năm qua. Chúc bạn đêm Noel rực rỡ, nhiều niềm vui nhỏ bé mỗi ngày và một năm mới thật bùng nổ, trọn vẹn mọi ước mơ.',
  },
  {
    label: 'Ngắn gọn',
    title: 'Chúc Mừng Giáng Sinh',
    message:
      'Chúc bạn một mùa Giáng Sinh ấm áp, an lành và luôn được bao bọc bởi những điều tử tế, ngọt ngào nhất.',
  },
];

export const MUSIC_TRACKS = [
  { id: 'we-wish', label: 'We Wish You a Merry Christmas (Hộp nhạc)' },
  { id: 'jingle-bells', label: 'Jingle Bells (Chuông vàng dịu nhẹ)' },
  { id: 'silent-night', label: 'Silent Night (Đêm thánh an lành)' },
  { id: 'none', label: 'Không phát nhạc nền' },
];

export function getTemplateById(id) {
  return CARD_TEMPLATES.find((t) => t.id === id) || CARD_TEMPLATES[0];
}

export function getMusicLabel(id) {
  const found = MUSIC_TRACKS.find((t) => t.id === id);
  return found ? found.label : MUSIC_TRACKS[0].label;
}

/**
 * Chuẩn hóa danh sách ảnh kèm chú thích từ thiệp mới hoặc thiệp cũ.
 * @returns {Array<{ url: string, caption: string }>}
 */
export function getCardPhotoItems(data) {
  if (!data) return [];
  let urls = [];
  if (Array.isArray(data.imageUrls) && data.imageUrls.length > 0) {
    urls = data.imageUrls.filter((u) => typeof u === 'string' && u.trim() !== '');
  } else if (typeof data.imageUrl === 'string' && data.imageUrl.trim() !== '') {
    urls = [data.imageUrl.trim()];
  }
  const captions = Array.isArray(data.imageCaptions) ? data.imageCaptions : [];
  return urls.map((url, idx) => ({
    url,
    caption: typeof captions[idx] === 'string' ? captions[idx].trim() : '',
  }));
}

export function getCardPhotos(data) {
  return getCardPhotoItems(data).map((item) => item.url);
}

function createOrnamentSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 80 18');
  svg.setAttribute('class', 'greeting-card__ornament');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute(
    'd',
    'M4 9 H31 M49 9 H76 M40 2 L42.2 6.8 L47 9 L42.2 11.2 L40 16 L37.8 11.2 L33 9 L37.8 6.8 Z'
  );
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.2');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('fill-opacity', '0.35');
  path.setAttribute('stroke-linecap', 'round');

  svg.appendChild(path);
  return svg;
}

/**
 * Mở hộp xem ảnh toàn màn hình (lightbox) hỗ trợ chú thích, chuyển ảnh trước/sau và phím Esc.
 */
export function openPhotoLightbox(photoItems, startIndex = 0, senderName = '', onClose = null) {
  if (!Array.isArray(photoItems) || photoItems.length === 0) return;

  const items = photoItems.map((entry) =>
    typeof entry === 'string' ? { url: entry, caption: '' } : { url: entry.url, caption: entry.caption || '' }
  );

  let index = Math.max(0, Math.min(startIndex, items.length - 1));
  const overlay = document.createElement('div');
  overlay.className = 'lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Xem ảnh kỷ niệm');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'lightbox__close';
  closeBtn.setAttribute('aria-label', 'Đóng xem ảnh');
  closeBtn.textContent = '×';

  const imgWrap = document.createElement('div');
  imgWrap.className = 'lightbox__img-wrap';

  const img = document.createElement('img');
  img.className = 'lightbox__img';
  img.referrerPolicy = 'no-referrer';
  imgWrap.appendChild(img);

  const captionEl = document.createElement('p');
  captionEl.className = 'lightbox__caption';

  const bar = document.createElement('div');
  bar.className = 'lightbox__bar';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn btn-secondary btn-sm';
  prevBtn.textContent = 'Ảnh trước';

  const counter = document.createElement('span');
  counter.style.fontFamily = 'var(--font-mono)';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-secondary btn-sm';
  nextBtn.textContent = 'Ảnh sau';

  const update = () => {
    const active = items[index];
    img.src = active.url;
    img.alt = active.caption || `Ảnh kỷ niệm ${index + 1} từ ${senderName || 'người gửi'}`;
    if (active.caption) {
      captionEl.textContent = active.caption;
      captionEl.classList.remove('is-hidden');
    } else {
      captionEl.textContent = '';
      captionEl.classList.add('is-hidden');
    }
    counter.textContent = `${index + 1} / ${items.length}`;
  };

  const cleanup = () => {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    if (typeof onClose === 'function') onClose();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') cleanup();
    if (items.length > 1 && e.key === 'ArrowLeft') {
      index = (index - 1 + items.length) % items.length;
      update();
    }
    if (items.length > 1 && e.key === 'ArrowRight') {
      index = (index + 1) % items.length;
      update();
    }
  };

  closeBtn.addEventListener('click', cleanup);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) cleanup();
  });

  if (items.length > 1) {
    prevBtn.addEventListener('click', () => {
      index = (index - 1 + items.length) % items.length;
      update();
    });
    nextBtn.addEventListener('click', () => {
      index = (index + 1) % items.length;
      update();
    });
    bar.append(prevBtn, counter, nextBtn);
  } else {
    bar.append(counter);
  }

  overlay.append(closeBtn, imgWrap, captionEl, bar);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(overlay);
  update();
  closeBtn.focus();
}

function createPhotoCarousel(photoItems, senderText, options = {}) {
  const enableLightbox = Boolean(options.enableLightbox);
  const slideDuration = options.slideDuration || 4200;
  const onSlideshowStateChange = options.onSlideshowStateChange;

  const wrap = document.createElement('div');
  wrap.className = 'card-carousel';
  wrap.style.setProperty('--slide-duration', `${slideDuration}ms`);

  const viewport = document.createElement('div');
  viewport.className = 'card-carousel__viewport';

  const track = document.createElement('div');
  track.className = 'card-carousel__track';

  const slides = photoItems.map((item, idx) => {
    const slide = document.createElement('div');
    slide.className = 'card-carousel__slide';
    const img = document.createElement('img');
    img.src = item.url;
    img.alt = item.caption || `Ảnh kỷ niệm ${idx + 1} từ ${senderText}`;
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      slide.style.background = 'rgba(19, 45, 36, 0.8)';
      img.style.display = 'none';
    });
    if (enableLightbox) {
      slide.addEventListener('click', () => {
        const wasPlaying = isPlaying;
        pause(false);
        openPhotoLightbox(photoItems, idx, senderText, () => {
          if (wasPlaying && !isDestroyed) play();
        });
      });
    }
    slide.appendChild(img);
    track.appendChild(slide);
    return slide;
  });

  const counter = document.createElement('span');
  counter.className = 'card-carousel__counter';

  const autoplayBtn = document.createElement('button');
  autoplayBtn.type = 'button';
  autoplayBtn.className = 'card-carousel__autoplay';
  autoplayBtn.setAttribute('aria-pressed', 'false');

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'card-carousel__nav card-carousel__nav--prev';
  prevBtn.setAttribute('aria-label', 'Ảnh trước');
  prevBtn.textContent = '‹';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'card-carousel__nav card-carousel__nav--next';
  nextBtn.setAttribute('aria-label', 'Ảnh tiếp theo');
  nextBtn.textContent = '›';

  const progressTrack = document.createElement('div');
  progressTrack.className = 'card-carousel__progress';
  const progressBar = document.createElement('div');
  progressBar.className = 'card-carousel__progress-bar';
  progressTrack.appendChild(progressBar);

  const captionEl = document.createElement('p');
  captionEl.className = 'card-carousel__caption is-empty';

  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'card-carousel__dots';

  let current = 0;
  let isPlaying = false;
  let isHovered = false;
  let isDestroyed = false;
  let timer = null;

  const dotButtons = photoItems.map((_, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'card-carousel__dot';
    dot.setAttribute('aria-label', `Xem ảnh ${idx + 1}`);
    dot.addEventListener('click', () => {
      const dir = idx >= current ? 1 : -1;
      goTo(idx, dir);
    });
    dotsWrap.appendChild(dot);
    return dot;
  });

  function clearTimer() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function restartProgressAnimation() {
    progressBar.classList.remove('is-animating');
    void progressBar.offsetWidth;
    if (isPlaying && !isHovered) {
      progressBar.classList.add('is-animating');
    }
  }

  function scheduleNext() {
    clearTimer();
    if (!isPlaying || isHovered || isDestroyed) return;
    restartProgressAnimation();
    timer = window.setTimeout(() => {
      goTo(current + 1, 1);
    }, slideDuration);
  }

  function updateAutoplayUi() {
    wrap.classList.toggle('is-playing', isPlaying && !isHovered);
    autoplayBtn.setAttribute('aria-pressed', String(isPlaying));
    autoplayBtn.textContent = isPlaying ? 'Tạm dừng' : 'Tự động phát';
    if (typeof onSlideshowStateChange === 'function') {
      onSlideshowStateChange(isPlaying);
    }
  }

  function goTo(nextIdx, direction = 1) {
    const prevIdx = current;
    current = (nextIdx + photoItems.length) % photoItems.length;

    slides.forEach((slide, idx) => {
      slide.classList.remove('is-active', 'is-prev-exit', 'is-next-exit');
      if (idx === prevIdx && prevIdx !== current) {
        slide.classList.add(direction >= 0 ? 'is-prev-exit' : 'is-next-exit');
      }
      if (idx === current) {
        slide.classList.add('is-active');
      }
    });

    const activeCaption = photoItems[current].caption;
    if (activeCaption) {
      captionEl.textContent = activeCaption;
      captionEl.classList.remove('is-empty');
    } else {
      captionEl.textContent = '';
      captionEl.classList.add('is-empty');
    }

    counter.textContent = `${current + 1} / ${photoItems.length}`;
    dotButtons.forEach((d, i) => d.classList.toggle('is-active', i === current));
    scheduleNext();
  }

  function play() {
    if (isDestroyed) return;
    isPlaying = true;
    updateAutoplayUi();
    scheduleNext();
  }

  function pause(notify = true) {
    isPlaying = false;
    clearTimer();
    progressBar.classList.remove('is-animating');
    wrap.classList.remove('is-playing');
    autoplayBtn.setAttribute('aria-pressed', 'false');
    autoplayBtn.textContent = 'Tự động phát';
    if (notify && typeof onSlideshowStateChange === 'function') {
      onSlideshowStateChange(false);
    }
  }

  function toggle() {
    if (isPlaying) pause();
    else play();
  }

  autoplayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggle();
  });

  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goTo(current - 1, -1);
  });
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goTo(current + 1, 1);
  });

  viewport.addEventListener('mouseenter', () => {
    isHovered = true;
    clearTimer();
    progressBar.classList.remove('is-animating');
    wrap.classList.remove('is-playing');
  });
  viewport.addEventListener('mouseleave', () => {
    isHovered = false;
    if (isPlaying && !isDestroyed) {
      wrap.classList.add('is-playing');
      scheduleNext();
    }
  });

  let startX = 0;
  viewport.addEventListener(
    'touchstart',
    (e) => {
      startX = e.touches[0].clientX;
    },
    { passive: true }
  );
  viewport.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) {
        if (dx < 0) goTo(current + 1, 1);
        else goTo(current - 1, -1);
      }
    },
    { passive: true }
  );

  viewport.append(track, autoplayBtn, counter, prevBtn, nextBtn, progressTrack);
  wrap.append(viewport, captionEl, dotsWrap);
  goTo(0, 1);
  updateAutoplayUi();

  return {
    element: wrap,
    controller: {
      play,
      pause,
      toggle,
      next: () => goTo(current + 1, 1),
      prev: () => goTo(current - 1, -1),
      isPlaying: () => isPlaying,
      destroy: () => {
        isDestroyed = true;
        clearTimer();
      },
    },
  };
}

/**
 * Render thẻ thiệp Giáng Sinh hoàn toàn bằng DOM API + textContent (zero innerHTML XSS).
 * Trả về slideshow controller nếu thiệp có >= 2 ảnh, ngược lại trả về null.
 */
export function renderGreetingCard(container, data, options = {}) {
  const template = getTemplateById(data.templateId);
  const titleText = (data.title || '').trim() || template.sampleTitle;
  const recipientText = (data.recipientName || '').trim() || 'Người thương';
  const senderText = (data.senderName || '').trim() || 'Người gửi bí mật';
  const messageText =
    (data.message || '').trim() ||
    'Chúc bạn một mùa Giáng Sinh ấm áp, bình an và thật nhiều ánh đèn lung linh bên người thương.';
  const photoItems = getCardPhotoItems(data);
  const enableLightbox = Boolean(options.enableLightbox);

  const card = document.createElement('article');
  card.className = 'greeting-card';
  card.dataset.template = template.id;

  const bgImg = document.createElement('img');
  bgImg.className = 'greeting-card__bg';
  bgImg.src = template.image;
  bgImg.alt = template.name;
  bgImg.referrerPolicy = 'no-referrer';
  bgImg.addEventListener('error', () => {
    bgImg.style.display = 'none';
  });

  const scrim = document.createElement('div');
  scrim.className = 'greeting-card__scrim';

  const sparkles = createSparkleLayer(14);

  const frame = document.createElement('div');
  frame.className = 'greeting-card__frame';

  const headingGroup = document.createElement('div');
  headingGroup.className = 'greeting-card__heading-group';

  const eyebrow = document.createElement('p');
  eyebrow.className = 'greeting-card__eyebrow';
  eyebrow.textContent = 'Noël D’Or';

  const titleEl = document.createElement('h3');
  titleEl.className = 'greeting-card__title';
  titleEl.textContent = titleText;

  const recipientEl = document.createElement('p');
  recipientEl.className = 'greeting-card__recipient';
  recipientEl.textContent = `Gửi tặng: ${recipientText}`;

  headingGroup.append(eyebrow, titleEl, recipientEl);
  frame.appendChild(headingGroup);

  let slideshowController = null;

  if (photoItems.length === 1) {
    const singleWrap = document.createElement('div');
    singleWrap.className = 'greeting-card__single-photo';

    const photoWrap = document.createElement('div');
    photoWrap.className = `greeting-card__photo-wrap${enableLightbox ? ' greeting-card__photo-wrap--interactive' : ''}`;

    const photoImg = document.createElement('img');
    photoImg.className = 'greeting-card__photo';
    photoImg.src = photoItems[0].url;
    photoImg.alt = photoItems[0].caption || `Ảnh kỷ niệm từ ${senderText}`;
    photoImg.referrerPolicy = 'no-referrer';
    photoImg.addEventListener('error', () => {
      photoWrap.style.display = 'none';
    });
    if (enableLightbox) {
      photoWrap.addEventListener('click', () => openPhotoLightbox(photoItems, 0, senderText));
    }

    photoWrap.appendChild(photoImg);
    singleWrap.appendChild(photoWrap);

    if (photoItems[0].caption) {
      const capEl = document.createElement('p');
      capEl.className = 'greeting-card__photo-caption';
      capEl.textContent = photoItems[0].caption;
      singleWrap.appendChild(capEl);
    }

    frame.appendChild(singleWrap);
  } else if (photoItems.length > 1) {
    const carousel = createPhotoCarousel(photoItems, senderText, options);
    slideshowController = carousel.controller;
    frame.appendChild(carousel.element);
  } else {
    frame.appendChild(createOrnamentSvg());
  }

  const msgEl = document.createElement('p');
  msgEl.className = 'greeting-card__message';
  msgEl.textContent = messageText;

  const footer = document.createElement('div');
  footer.className = 'greeting-card__footer';

  const fromLabel = document.createElement('span');
  fromLabel.className = 'greeting-card__from-label';
  fromLabel.textContent = 'Thương gửi từ';

  const senderEl = document.createElement('span');
  senderEl.className = 'greeting-card__sender';
  senderEl.textContent = senderText;

  footer.append(fromLabel, senderEl);
  frame.append(msgEl, footer);

  card.append(bgImg, scrim, sparkles, frame);
  container.replaceChildren(card);
  return slideshowController;
}

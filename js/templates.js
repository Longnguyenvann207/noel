/**
 * Danh mục mẫu thiệp Giáng Sinh, gợi ý lời chúc và hàm render thẻ thiệp an toàn (chống XSS).
 */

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
 * Render thẻ thiệp Giáng Sinh hoàn toàn bằng DOM API + textContent (zero innerHTML XSS).
 */
export function renderGreetingCard(container, data) {
  const template = getTemplateById(data.templateId);
  const titleText = (data.title || '').trim() || template.sampleTitle;
  const recipientText = (data.recipientName || '').trim() || 'Người thương';
  const senderText = (data.senderName || '').trim() || 'Người gửi bí mật';
  const messageText =
    (data.message || '').trim() ||
    'Chúc bạn một mùa Giáng Sinh ấm áp, bình an và thật nhiều ánh đèn lung linh bên người thương.';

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

  if (data.imageUrl) {
    const photoWrap = document.createElement('div');
    photoWrap.className = 'greeting-card__photo-wrap';

    const photoImg = document.createElement('img');
    photoImg.className = 'greeting-card__photo';
    photoImg.src = data.imageUrl;
    photoImg.alt = `Ảnh kỷ niệm từ ${senderText}`;
    photoImg.referrerPolicy = 'no-referrer';
    photoImg.addEventListener('error', () => {
      photoWrap.style.display = 'none';
    });

    photoWrap.appendChild(photoImg);
    frame.appendChild(photoWrap);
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

  card.append(bgImg, scrim, frame);
  container.replaceChildren(card);
}

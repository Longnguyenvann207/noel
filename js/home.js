/**
 * Logic cho trang chủ Noël D'Or (index.html).
 */
import { initSnowfall, initFairyLights } from './snow.js';
import { CARD_TEMPLATES } from './templates.js';

function renderTemplateGallery() {
  const grid = document.getElementById('template-grid');
  if (!grid) return;

  const fragment = document.createDocumentFragment();
  CARD_TEMPLATES.forEach((tpl) => {
    const article = document.createElement('article');
    article.className = 'template-card';

    const thumb = document.createElement('div');
    thumb.className = 'template-thumb';

    const img = document.createElement('img');
    img.src = tpl.image;
    img.alt = tpl.name;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      img.style.display = 'none';
    });

    const overlay = document.createElement('div');
    overlay.className = 'template-thumb-overlay';

    const sampleTitle = document.createElement('span');
    sampleTitle.className = 'template-sample-text';
    sampleTitle.textContent = tpl.sampleTitle;

    const sampleSub = document.createElement('span');
    sampleSub.className = 'template-sample-sub';
    sampleSub.textContent = tpl.sampleSub;

    overlay.append(sampleTitle, sampleSub);
    thumb.append(img, overlay);

    const body = document.createElement('div');
    body.className = 'template-body';

    const name = document.createElement('h3');
    name.className = 'template-name';
    name.textContent = tpl.name;

    const desc = document.createElement('p');
    desc.className = 'template-desc';
    desc.textContent = tpl.description;

    const cta = document.createElement('a');
    cta.className = 'btn btn-secondary btn-sm btn-block';
    cta.href = `./create.html?template=${encodeURIComponent(tpl.id)}`;
    cta.textContent = 'Chọn mẫu này';

    body.append(name, desc, cta);
    article.append(thumb, body);
    fragment.appendChild(article);
  });

  grid.replaceChildren(fragment);
}

initFairyLights();
initSnowfall(28);
renderTemplateGallery();
